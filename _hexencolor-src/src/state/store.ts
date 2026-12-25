import { useSyncExternalStore } from 'react';
import {
  cleanName,
  createPalette,
  isBlank,
  newId,
  snapshot,
  type Palette,
  type Snapshot,
} from '../lib/palette/model';
import { autoToPrune, makeVersion, startsNewVersion, type Version } from '../lib/palette/history';
import { makeBackup, parseBackup, planImport, resolveImport, type Decision, type ImportItem } from '../lib/palette/backup';
import type { Storage } from '../lib/storage/db';

export const SAMPLE = { name: 'Daikeru CS', hexes: ['#1E4FFF', '#0C1F66', '#111111', '#FF2D2D', '#00F2FE'] };

export type AppState = {
  ready: boolean;
  persistent: boolean;
  palettes: Palette[]; // guardadas, la más reciente primero
  draft: Palette | null; // paleta sin guardar (a lo más una)
  activeId: string | null;
  selectedId: string | null;
  canUndo: boolean;
  canRedo: boolean;
  /** Color mostrado en Paleta sin agregarlo (por ejemplo, desde el Mezclador). */
  previewHex: string | null;
};

type Stacks = { past: Snapshot[]; future: Snapshot[] };
const MAX_UNDO = 200;
const same = (a: Snapshot, b: Snapshot) => JSON.stringify(a) === JSON.stringify(b);
const byRecent = (a: Palette, b: Palette) => b.updatedAt - a.updatedAt;

export class AppStore {
  private state: AppState = {
    ready: false,
    persistent: true,
    palettes: [],
    draft: null,
    activeId: null,
    selectedId: null,
    canUndo: false,
    canRedo: false,
    previewHex: null,
  };
  private listeners = new Set<() => void>();
  private stacks = new Map<string, Stacks>();
  private storage!: Storage;
  private lastMerge: { key: string; paletteId: string; at: number } | null = null;
  now: () => number = () => Date.now();

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };
  get = () => this.state;

  private set(patch: Partial<AppState>) {
    const next = { ...this.state, ...patch };
    const st = next.activeId ? this.stacks.get(next.activeId) : undefined;
    next.canUndo = !!st?.past.length;
    next.canRedo = !!st?.future.length;
    this.state = next;
    this.listeners.forEach((l) => l());
  }

  /** Paleta activa (guardada o borrador). */
  active(): Palette | null {
    const { activeId, draft, palettes } = this.state;
    if (draft && draft.id === activeId) return draft;
    return palettes.find((p) => p.id === activeId) ?? null;
  }

  // ---------- Carga ----------

  async init(storage: Storage) {
    this.storage = storage;
    let palettes = await this.safe(() => storage.getAll<Palette>('paletas'), []);
    let draft = (await this.safe(() => storage.getMeta<Palette>('borrador'), undefined)) ?? null;
    const saved = await this.safe(() => storage.getMeta<{ id: string; selectedId: string | null }>('activa'), undefined);

    // La paleta de ejemplo se carga solo en la primera visita.
    if (!(await this.safe(() => storage.getMeta<boolean>('sembrada'), false))) {
      const p = { ...createPalette(SAMPLE.name, SAMPLE.hexes, this.now()), saved: true };
      palettes = [p, ...palettes];
      await this.write(() => storage.put('paletas', p));
      await this.write(() => storage.setMeta('sembrada', true));
      await this.write(() => storage.setMeta('activa', { id: p.id, selectedId: p.colors[0].id }));
      this.set({ ready: true, persistent: storage.persistent && this.state.persistent, palettes, draft, activeId: p.id, selectedId: p.colors[0].id });
      return;
    }

    const exists = (id?: string) => !!id && (draft?.id === id || palettes.some((p) => p.id === id));
    let activeId = exists(saved?.id) ? saved!.id : draft?.id ?? palettes.sort(byRecent)[0]?.id ?? null;
    if (!activeId) {
      draft = createPalette('', [], this.now());
      activeId = draft.id;
    }
    this.set({
      ready: true,
      persistent: storage.persistent && this.state.persistent,
      palettes: palettes.sort(byRecent),
      draft,
      activeId,
      selectedId: saved?.id === activeId ? saved.selectedId : null,
    });
  }

  private async safe<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
    try {
      return await fn();
    } catch {
      this.set({ persistent: false });
      return fallback;
    }
  }
  private write(fn: () => Promise<void>) {
    return this.safe(fn, undefined);
  }
  private persistActive() {
    void this.write(() => this.storage.setMeta('activa', { id: this.state.activeId, selectedId: this.state.selectedId }));
  }

  // ---------- Selección ----------

  setActive(id: string) {
    if (id === this.state.activeId) return;
    const p = id === this.state.draft?.id ? this.state.draft : this.state.palettes.find((x) => x.id === id);
    if (!p) return;
    this.set({ activeId: id, selectedId: p.colors[0]?.id ?? null, previewHex: null });
    this.persistActive();
  }
  select(colorId: string | null) {
    this.set({ selectedId: colorId, previewHex: null });
    this.persistActive();
  }
  setPreview(hex: string | null) {
    this.set({ previewHex: hex });
  }

  // ---------- Edición ----------

  /**
   * Aplica un cambio a una paleta (la activa por defecto), con deshacer, historial y guardado automático.
   * Con `merge`, los cambios seguidos con la misma clave (menos de 1 s entre sí) son un solo paso de deshacer:
   * así arrastrar un selector no llena la pila.
   */
  edit(fn: (s: Snapshot) => Snapshot, paletteId = this.state.activeId, merge?: string) {
    const p = this.find(paletteId);
    if (!p) return;
    const prev = snapshot(p);
    const next = fn(prev);
    if (same(prev, next)) return;
    const st = this.stacksOf(p.id);
    const now = this.now();
    const m = this.lastMerge;
    const merging = !!merge && m?.key === merge && m.paletteId === p.id && now - m.at < 1000 && st.past.length > 0;
    if (!merging) {
      st.past.push(prev);
      if (st.past.length > MAX_UNDO) st.past.shift();
    }
    st.future = [];
    this.lastMerge = merge ? { key: merge, paletteId: p.id, at: now } : null;
    this.apply(p, next);
  }

  undo() {
    const p = this.active();
    const st = p && this.stacks.get(p.id);
    if (!p || !st?.past.length) return;
    st.future.push(snapshot(p));
    this.apply(p, st.past.pop()!);
  }
  redo() {
    const p = this.active();
    const st = p && this.stacks.get(p.id);
    if (!p || !st?.future.length) return;
    st.past.push(snapshot(p));
    this.apply(p, st.future.pop()!);
  }

  private apply(p: Palette, next: Snapshot, opts: { skipVersion?: boolean } = {}) {
    const now = this.now();
    if (p.saved) {
      if (!opts.skipVersion && startsNewVersion(p.lastEditAt, now)) void this.addVersion(makeVersion(p.id, snapshot(p), false, undefined, now));
      const np: Palette = { ...p, ...next, name: next.name || p.name, updatedAt: now, lastEditAt: now };
      this.set({ palettes: [np, ...this.state.palettes.filter((x) => x.id !== p.id)] });
      void this.write(() => this.storage.put('paletas', np));
    } else {
      const np: Palette = { ...p, ...next, updatedAt: now };
      this.set({ draft: np });
      void this.write(() => this.storage.setMeta('borrador', np));
    }
    const colors = next.colors;
    if (this.state.activeId === p.id && this.state.selectedId && !colors.some((c) => c.id === this.state.selectedId)) {
      this.set({ selectedId: colors.at(-1)?.id ?? null });
      this.persistActive();
    }
  }

  private find(id: string | null) {
    if (!id) return null;
    return this.state.draft?.id === id ? this.state.draft : this.state.palettes.find((p) => p.id === id) ?? null;
  }
  private stacksOf(id: string) {
    if (!this.stacks.has(id)) this.stacks.set(id, { past: [], future: [] });
    return this.stacks.get(id)!;
  }

  // ---------- Ciclo de vida de paletas ----------

  /** Hay un borrador con contenido que se perdería con "Nueva". */
  hasUnsavedDraft() {
    return !!this.state.draft && !isBlank(this.state.draft);
  }

  /** "Nueva": todo en blanco, sin guardar nada. Si hay un borrador con contenido, la interfaz debe preguntar antes. */
  newPalette() {
    const draft = createPalette('', [], this.now());
    if (this.state.draft) this.stacks.delete(this.state.draft.id);
    this.set({ draft, activeId: draft.id, selectedId: null, previewHex: null });
    void this.write(() => this.storage.setMeta('borrador', draft));
    this.persistActive();
  }

  /** Guarda el borrador con nombre (obligatorio). Desde ahí entra en Guardadas y sus cambios se guardan solos. */
  async saveDraft(name: string): Promise<Palette | null> {
    const d = this.state.draft;
    const n = cleanName(name);
    if (!d || !n) return null;
    const p: Palette = { ...d, name: n, saved: true, updatedAt: this.now(), lastEditAt: undefined };
    this.set({ palettes: [p, ...this.state.palettes], draft: null });
    await this.write(() => this.storage.put('paletas', p));
    await this.write(() => this.storage.setMeta('borrador', undefined));
    return p;
  }

  rename(id: string, name: string) {
    const n = cleanName(name);
    if (!n) return;
    this.edit((s) => ({ ...s, name: n }), id);
  }

  async duplicate(id: string) {
    const src = this.find(id);
    if (!src) return null;
    const now = this.now();
    const p: Palette = {
      ...src,
      id: newId(),
      name: cleanName(`${src.name || 'Paleta'} (copia)`),
      colors: src.colors.map((c) => ({ ...c, id: newId() })),
      saved: true,
      createdAt: now,
      updatedAt: now,
      lastEditAt: undefined,
    };
    this.set({ palettes: [p, ...this.state.palettes] });
    await this.write(() => this.storage.put('paletas', p));
    return p;
  }

  async remove(id: string) {
    const versions = await this.safe(() => this.storage.versionsOf(id), []);
    await this.write(() => this.storage.delete('paletas', id));
    for (const v of versions) await this.write(() => this.storage.delete('versiones', v.id));
    this.stacks.delete(id);
    const palettes = this.state.palettes.filter((p) => p.id !== id);
    this.set({ palettes });
    if (this.state.activeId === id) {
      const next = this.state.draft?.id ?? palettes[0]?.id;
      if (next) this.setActive(next);
      else this.newPalette();
    }
  }

  /** Abre una paleta nueva sin guardar con estos colores (por ejemplo, desde Importar o un enlace compartido). */
  openAsDraft(name: string, colors: Snapshot['colors'], author?: string) {
    const draft: Palette = { ...createPalette(name, [], this.now()), colors, author };
    this.set({ draft, activeId: draft.id, selectedId: colors[0]?.id ?? null, previewHex: null });
    void this.write(() => this.storage.setMeta('borrador', draft));
    this.persistActive();
  }

  /** Guarda directamente una paleta nueva en Guardadas (Importar, Rampas, enlace compartido). */
  async addSaved(name: string, colors: Snapshot['colors'], author?: string) {
    const p: Palette = { ...createPalette(name, [], this.now()), colors, author, saved: true };
    this.set({ palettes: [p, ...this.state.palettes] });
    await this.write(() => this.storage.put('paletas', p));
    return p;
  }

  // ---------- Degradados y mallas: el trabajo en curso se guarda solo ----------

  async loadDoc<T extends { id: string }>(name: 'degradados' | 'mallas'): Promise<T | undefined> {
    if (!this.storage) return undefined;
    const all = await this.safe(() => this.storage.getAll<T>(name), []);
    return all.find((d) => d.id === 'actual');
  }
  saveDoc<T extends { id: string }>(name: 'degradados' | 'mallas', value: T) {
    if (this.storage) void this.write(() => this.storage.put(name, value));
  }

  // ---------- Historial ----------

  private async addVersion(v: Version) {
    await this.write(() => this.storage.put('versiones', v));
    const all = await this.safe(() => this.storage.versionsOf(v.paletteId), []);
    for (const id of autoToPrune(all)) await this.write(() => this.storage.delete('versiones', id));
  }

  async versions(paletteId: string): Promise<Version[]> {
    return (await this.safe(() => this.storage.versionsOf(paletteId), [])).sort((a, b) => b.at - a.at);
  }

  async saveVersion(paletteId: string, label: string) {
    const p = this.find(paletteId);
    if (!p?.saved) return;
    await this.addVersion(makeVersion(p.id, snapshot(p), true, cleanName(label) || undefined, this.now()));
  }

  /** Restaurar guarda primero el estado actual. */
  async restoreVersion(v: Version) {
    const p = this.find(v.paletteId);
    if (!p) return;
    await this.addVersion(makeVersion(p.id, snapshot(p), false, 'Antes de restaurar', this.now()));
    const st = this.stacksOf(p.id);
    st.past.push(snapshot(p));
    st.future = [];
    this.apply({ ...p, lastEditAt: this.now() }, v.snapshot, { skipVersion: true });
  }

  // ---------- Respaldo ----------

  async exportBackup() {
    const versiones = await this.safe(() => this.storage.getAll<Version>('versiones'), []);
    return makeBackup(this.state.palettes, versiones, new Date(this.now()));
  }

  /** Lee un respaldo y clasifica sus paletas. Lanza Error con mensaje para la persona si no es válido. */
  planRestore(text: string) {
    const { paletas, versiones } = parseBackup(text);
    return { plan: planImport(paletas, this.state.palettes), versiones };
  }

  async applyRestore(plan: ImportItem[], versiones: Version[], decisions: Record<string, Decision>) {
    const existing = await this.safe(() => this.storage.getAll<Version>('versiones'), []);
    const { write, addVersions } = resolveImport(plan, decisions, versiones, new Set(existing.map((v) => v.id)));
    for (const p of write) await this.write(() => this.storage.put('paletas', p));
    for (const v of addVersions) await this.write(() => this.storage.put('versiones', v));
    const ids = new Set(write.map((p) => p.id));
    for (const id of ids) this.stacks.delete(id);
    this.set({ palettes: [...write, ...this.state.palettes.filter((p) => !ids.has(p.id))].sort(byRecent) });
    return { added: write.length, skipped: plan.length - write.length };
  }
}

export const store = new AppStore();

export function useApp<T>(select: (s: AppState) => T): T {
  return useSyncExternalStore(store.subscribe, () => select(store.get()));
}
export const useActive = () => useApp((s) => (s.draft?.id === s.activeId ? s.draft : s.palettes.find((p) => p.id === s.activeId) ?? null));
