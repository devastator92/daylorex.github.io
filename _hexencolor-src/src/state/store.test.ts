import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppStore, SAMPLE } from './store';
import { MemoryStorage, openStorage } from '../lib/storage/db';
import { addColors, sortColors } from '../lib/palette/model';
import { GROUP_MS } from '../lib/palette/history';

const flush = () => new Promise((r) => setTimeout(r, 20));
const reload = async () => {
  const s = new AppStore();
  await s.init(await openStorage());
  return s;
};

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
});

describe('primera visita y recarga', () => {
  it('carga Daikeru CS solo la primera vez', async () => {
    const s = await reload();
    expect(s.get().palettes.map((p) => p.name)).toEqual([SAMPLE.name]);
    expect(s.active()!.colors.map((c) => c.hex)).toEqual(SAMPLE.hexes);
    await s.remove(s.get().palettes[0].id);
    await flush();
    const s2 = await reload();
    expect(s2.get().palettes).toHaveLength(0);
    expect(s2.active()!.saved).toBe(false);
  });

  it('una paleta de 20 colores sigue ahí al recargar, con nombres y hex', async () => {
    const s = await reload();
    s.newPalette();
    const hexes = Array.from({ length: 20 }, (_, i) => '#' + (i * 0x0c0a07 + 0x101010).toString(16).padStart(6, '0').toUpperCase());
    s.edit((p) => ({ ...p, colors: addColors([], hexes).map((c, i) => ({ ...c, name: `Color ${i + 1}` })) }));
    await s.saveDraft('Veinte');
    await flush();
    const s2 = await reload();
    const p = s2.get().palettes.find((x) => x.name === 'Veinte')!;
    expect(p.colors.map((c) => c.hex)).toEqual(hexes);
    expect(p.colors.map((c) => c.name)).toEqual(hexes.map((_, i) => `Color ${i + 1}`));
    expect(s2.active()!.id).toBe(p.id);
  });

  it('el borrador "Sin guardar" sobrevive a una recarga y no aparece en Guardadas', async () => {
    const s = await reload();
    s.newPalette();
    s.edit((p) => ({ ...p, colors: addColors(p.colors, ['#123456']) }));
    await flush();
    const s2 = await reload();
    expect(s2.active()!.saved).toBe(false);
    expect(s2.active()!.colors[0].hex).toBe('#123456');
    expect(s2.get().palettes.some((p) => p.id === s2.active()!.id)).toBe(false);
  });

  it('sin IndexedDB sigue funcionando en memoria y lo avisa', async () => {
    const s = new AppStore();
    await s.init(new MemoryStorage());
    expect(s.get().persistent).toBe(false);
    expect(s.active()).not.toBeNull();
  });
});

describe('nueva, guardar y deshacer', () => {
  it('"Nueva" deja todo en blanco y no guarda nada', async () => {
    const s = await reload();
    s.newPalette();
    expect(s.active()!.colors).toHaveLength(0);
    expect(s.active()!.name).toBe('');
    expect(s.get().palettes).toHaveLength(1);
    expect(s.hasUnsavedDraft()).toBe(false);
    s.edit((p) => ({ ...p, colors: addColors(p.colors, ['#FF0000']) }));
    expect(s.hasUnsavedDraft()).toBe(true);
  });
  it('guardar exige nombre', async () => {
    const s = await reload();
    s.newPalette();
    expect(await s.saveDraft('   ')).toBeNull();
    expect((await s.saveDraft('Mía'))!.saved).toBe(true);
    expect(s.get().palettes.map((p) => p.name)).toContain('Mía');
  });
  it('deshacer y rehacer', async () => {
    const s = await reload();
    const before = s.active()!.colors.map((c) => c.hex);
    s.edit((p) => ({ ...p, colors: sortColors(p.colors, 'invertir') }));
    expect(s.get().canUndo).toBe(true);
    s.undo();
    expect(s.active()!.colors.map((c) => c.hex)).toEqual(before);
    s.redo();
    expect(s.active()!.colors.map((c) => c.hex)).toEqual([...before].reverse());
  });
});

describe('fusión de pasos', () => {
  it('cambios seguidos al mismo color son un solo paso de deshacer', async () => {
    const s = await reload();
    let t = 0;
    s.now = () => t;
    const c = s.active()!.colors[0];
    for (const hex of ['#000001', '#000002', '#000003']) {
      t += 100;
      s.edit((p) => ({ ...p, colors: p.colors.map((x) => (x.id === c.id ? { ...x, hex } : x)) }), undefined, `color:${c.id}`);
    }
    s.undo();
    expect(s.active()!.colors[0].hex).toBe('#1E4FFF');
    expect(s.get().canUndo).toBe(false);
  });
});

describe('historial', () => {
  it('ediciones seguidas son una sola versión; tras 10 minutos, otra', async () => {
    const s = await reload();
    let t = 1_000_000;
    s.now = () => t;
    const id = s.active()!.id;
    s.edit((p) => ({ ...p, colors: addColors(p.colors, ['#000001']) }));
    t += 60_000;
    s.edit((p) => ({ ...p, colors: addColors(p.colors, ['#000002']) }));
    await flush();
    expect(await s.versions(id)).toHaveLength(1);
    t += GROUP_MS;
    s.edit((p) => ({ ...p, colors: addColors(p.colors, ['#000003']) }));
    await flush();
    const vs = await s.versions(id);
    expect(vs).toHaveLength(2);
    expect(vs[1].snapshot.colors).toHaveLength(5); // estado anterior a la primera edición
  });
  it('restaurar guarda primero el estado actual', async () => {
    const s = await reload();
    const id = s.active()!.id;
    await s.saveVersion(id, 'Original');
    s.edit((p) => ({ ...p, colors: [] }));
    await flush();
    const manual = (await s.versions(id)).find((v) => v.manual)!;
    await s.restoreVersion(manual);
    await flush();
    expect(s.active()!.colors).toHaveLength(5);
    expect((await s.versions(id)).some((v) => v.label === 'Antes de restaurar' && v.snapshot.colors.length === 0)).toBe(true);
  });
});

describe('respaldo completo', () => {
  it('exportar y restaurar sin duplicar', async () => {
    const s = await reload();
    const backup = JSON.stringify(await s.exportBackup());
    const { plan, versiones } = s.planRestore(backup);
    expect(plan.every((p) => p.kind === 'igual')).toBe(true);
    const r = await s.applyRestore(plan, versiones, {});
    expect(r).toEqual({ added: 0, skipped: 1 });
    expect(s.get().palettes).toHaveLength(1);
  });
});
