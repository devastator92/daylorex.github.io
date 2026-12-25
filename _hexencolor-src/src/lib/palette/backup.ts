import { normalizeHex } from '../color/convert';
import { cleanName, newId, type ColorEntry, type Palette } from './model';
import type { Version } from './history';

export const BACKUP_KIND = 'hexencolor-respaldo';
export type Backup = { tipo: typeof BACKUP_KIND; version: 1; exportado: string; paletas: Palette[]; versiones: Version[] };

// Límites de lo que se acepta de un archivo externo.
const MAX_PALETTES = 2000;
const MAX_COLORS = 1000;
const MAX_VERSIONS = 20000;
const MAX_TEXT = 120;

export function makeBackup(paletas: Palette[], versiones: Version[], now = new Date()): Backup {
  return { tipo: BACKUP_KIND, version: 1, exportado: now.toISOString(), paletas, versiones };
}

const str = (v: unknown, max = MAX_TEXT) => (typeof v === 'string' ? v.slice(0, max) : undefined);
const num = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);

function readColors(raw: unknown): ColorEntry[] | null {
  if (!Array.isArray(raw)) return null;
  const out: ColorEntry[] = [];
  for (const c of raw.slice(0, MAX_COLORS)) {
    const hex = normalizeHex(typeof c === 'string' ? c : str((c as ColorEntry)?.hex, 10) ?? '');
    if (!hex) continue;
    const o = (typeof c === 'object' && c) || {};
    out.push({
      id: str((o as ColorEntry).id, 64) || newId(),
      hex,
      locked: (o as ColorEntry).locked === true,
      name: str((o as ColorEntry).name),
      role: str((o as ColorEntry).role, 40),
    });
  }
  return out;
}

/** Lee y valida un respaldo. Lanza un Error con mensaje en español si no es válido. */
export function parseBackup(text: string): { paletas: Palette[]; versiones: Version[] } {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('El archivo no es un JSON válido.');
  }
  const d = data as Partial<Backup>;
  if (!d || d.tipo !== BACKUP_KIND || !Array.isArray(d.paletas)) {
    throw new Error('Este archivo no es un respaldo de HexenColor. Para traer una paleta suelta usa Importar.');
  }
  const now = Date.now();
  const paletas: Palette[] = [];
  for (const p of d.paletas.slice(0, MAX_PALETTES)) {
    const colors = readColors((p as Palette)?.colors);
    const name = cleanName(str((p as Palette)?.name) ?? '');
    if (!colors || !name) continue;
    paletas.push({
      id: str((p as Palette).id, 64) || newId(),
      name,
      colors,
      createdAt: num((p as Palette).createdAt, now),
      updatedAt: num((p as Palette).updatedAt, now),
      saved: true,
      author: str((p as Palette).author),
    });
  }
  const ids = new Set(paletas.map((p) => p.id));
  const versiones: Version[] = [];
  for (const v of (Array.isArray(d.versiones) ? d.versiones : []).slice(0, MAX_VERSIONS)) {
    const snapColors = readColors((v as Version)?.snapshot?.colors);
    const pid = str((v as Version)?.paletteId, 64);
    if (!snapColors || !pid || !ids.has(pid)) continue;
    versiones.push({
      id: str((v as Version).id, 64) || newId(),
      paletteId: pid,
      at: num((v as Version).at, now),
      manual: (v as Version).manual === true,
      label: str((v as Version).label),
      snapshot: { name: cleanName(str((v as Version).snapshot?.name) ?? ''), colors: snapColors },
    });
  }
  if (!paletas.length) throw new Error('El respaldo no trae paletas válidas.');
  return { paletas, versiones };
}

const fingerprint = (p: Pick<Palette, 'name' | 'colors'>) =>
  JSON.stringify([p.name, p.colors.map((c) => [c.hex, c.name ?? '', c.locked, c.role ?? ''])]);

export type ImportItem =
  | { kind: 'nueva'; incoming: Palette }
  | { kind: 'igual'; incoming: Palette; existing: Palette }
  | { kind: 'conflicto'; incoming: Palette; existing: Palette };

/** Clasifica cada paleta del respaldo: nueva, idéntica a una existente (se omite) o en conflicto (hay que preguntar). */
export function planImport(incoming: Palette[], existing: Palette[]): ImportItem[] {
  const byId = new Map(existing.map((p) => [p.id, p]));
  const byPrint = new Map(existing.map((p) => [fingerprint(p), p]));
  return incoming.map((p) => {
    const same = byPrint.get(fingerprint(p));
    if (same) return { kind: 'igual', incoming: p, existing: same };
    const clash = byId.get(p.id);
    if (clash) return { kind: 'conflicto', incoming: p, existing: clash };
    return { kind: 'nueva', incoming: p };
  });
}

export type Decision = 'ambas' | 'reemplazar' | 'omitir';

/**
 * Aplica las decisiones. Devuelve las paletas a escribir y las versiones a agregar,
 * con ids nuevos cuando se conservan ambas.
 */
export function resolveImport(
  plan: ImportItem[],
  decisions: Record<string, Decision>,
  versions: Version[],
  existingVersionIds: Set<string>,
) {
  const write: Palette[] = [];
  const addVersions: Version[] = [];
  for (const item of plan) {
    if (item.kind === 'igual') continue;
    let target = item.incoming;
    if (item.kind === 'conflicto') {
      const d = decisions[item.incoming.id] ?? 'omitir';
      if (d === 'omitir') continue;
      if (d === 'ambas') target = { ...item.incoming, id: newId(), name: cleanName(`${item.incoming.name} (restaurada)`) };
    }
    write.push(target);
    for (const v of versions) {
      if (v.paletteId !== item.incoming.id) continue;
      if (target.id === item.incoming.id && existingVersionIds.has(v.id)) continue;
      addVersions.push({ ...v, id: target.id === item.incoming.id ? v.id : newId(), paletteId: target.id });
    }
  }
  return { write, addVersions };
}
