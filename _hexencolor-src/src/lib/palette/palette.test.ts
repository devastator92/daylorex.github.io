import { describe, expect, it } from 'vitest';
import { addColors, createPalette, entry, generate, isBlank, moveColor, parseHexList, sortColors, type ColorEntry } from './model';
import { autoToPrune, makeVersion, startsNewVersion, GROUP_MS } from './history';
import { makeBackup, parseBackup, planImport, resolveImport } from './backup';
import { harmony } from '../color/harmony';

const seq = (vals: number[]) => {
  let i = 0;
  return () => vals[i++ % vals.length];
};

describe('pegar hex', () => {
  it('uno o varios, con o sin #, 3 o 6 dígitos', () => {
    expect(parseHexList('#1E4FFF, 0c1f66 #111 ff2d2d\n#00F2FE')).toEqual(['#1E4FFF', '#0C1F66', '#111111', '#FF2D2D', '#00F2FE']);
  });
  it('ignora palabras que no son hex', () => {
    expect(parseHexList('cafe face #zzzzzz 12345 bad add #ff2d2d1')).toEqual([]);
  });
});

describe('operaciones', () => {
  const base = addColors([], ['#1E4FFF', '#0C1F66', '#111111', '#FF2D2D', '#00F2FE']);
  it('mover', () => {
    const m = moveColor(base, base[4].id, 0);
    expect(m.map((c) => c.hex)).toEqual(['#00F2FE', '#1E4FFF', '#0C1F66', '#111111', '#FF2D2D']);
  });
  it('ordenar conserva bloqueos, papeles e ids', () => {
    const cs: ColorEntry[] = base.map((c, i) => ({ ...c, locked: i === 3, role: i === 0 ? 'fondo' : undefined }));
    const s = sortColors(cs, 'tono');
    expect(s.map((c) => c.hex)).toEqual(['#111111', '#FF2D2D', '#00F2FE', '#1E4FFF', '#0C1F66']);
    expect(s.find((c) => c.hex === '#FF2D2D')!.locked).toBe(true);
    expect(s.find((c) => c.hex === '#1E4FFF')!.role).toBe('fondo');
    expect(new Set(s.map((c) => c.id))).toEqual(new Set(cs.map((c) => c.id)));
    expect(sortColors(cs, 'invertir').map((c) => c.id)).toEqual([...cs].reverse().map((c) => c.id));
  });
  it('en blanco: sin colores ni nombre', () => {
    expect(isBlank(createPalette())).toBe(true);
    expect(isBlank(createPalette('x'))).toBe(false);
  });
});

describe('generar', () => {
  it('respeta los bloqueados en su posición y usa el primero como base', () => {
    const cs = [entry('#000000'), entry('#FF2D2D', { locked: true }), entry('#FFFFFF')];
    const out = generate(cs, 'triadica', 3);
    expect(out).toHaveLength(3);
    expect(out[1]).toBe(cs[1]);
    const expected = harmony('#FF2D2D', 'triadica').filter((h) => h !== '#FF2D2D');
    expect([out[0].hex, out[2].hex]).toEqual(expected);
  });
  it('llega a la cantidad pedida y conserva bloqueados fuera de rango', () => {
    const cs = [entry('#111111'), entry('#222222'), entry('#1E4FFF', { locked: true })];
    const out = generate(cs, 'complementaria', 2, 'rgb', seq([0.1, 0.5, 0.5]));
    expect(out).toHaveLength(3);
    expect(out[2].hex).toBe('#1E4FFF');
    expect(generate([], 'cuadrada', 9, 'rgb', seq([0.3])).length).toBe(9);
    expect(new Set(generate([], 'cuadrada', 8, 'rgb', seq([0.3])).map((c) => c.hex)).size).toBe(8);
  });
});

describe('historial', () => {
  it('agrupa ediciones a menos de 10 minutos', () => {
    expect(startsNewVersion(undefined, 0)).toBe(true);
    expect(startsNewVersion(0, GROUP_MS - 1)).toBe(false);
    expect(startsNewVersion(0, GROUP_MS)).toBe(true);
  });
  it('conserva las últimas 50 automáticas y todas las manuales', () => {
    const snap = { name: 'x', colors: [] };
    const vs = [
      ...Array.from({ length: 60 }, (_, i) => makeVersion('p', snap, false, undefined, i)),
      ...Array.from({ length: 5 }, (_, i) => makeVersion('p', snap, true, 'm', i)),
    ];
    const prune = new Set(autoToPrune(vs));
    expect(prune.size).toBe(10);
    expect(vs.filter((v) => v.manual).every((v) => !prune.has(v.id))).toBe(true);
    expect(vs.filter((v) => !v.manual && v.at < 10).every((v) => prune.has(v.id))).toBe(true);
  });
});

describe('respaldo', () => {
  const a = { ...createPalette('A', ['#FF0000']), saved: true };
  const b = { ...createPalette('B', ['#00FF00']), saved: true };
  const v = makeVersion(a.id, { name: 'A', colors: a.colors }, true, 'uno');

  it('ida y vuelta', () => {
    const { paletas, versiones } = parseBackup(JSON.stringify(makeBackup([a, b], [v])));
    expect(paletas.map((p) => p.name)).toEqual(['A', 'B']);
    expect(versiones).toHaveLength(1);
  });
  it('rechaza archivos ajenos con un mensaje claro', () => {
    expect(() => parseBackup('no json')).toThrow('JSON válido');
    expect(() => parseBackup('{"nombre":"x","colores":[]}')).toThrow('Importar');
  });
  it('limpia datos no válidos', () => {
    const raw = makeBackup([{ ...a, colors: [{ id: 'x', hex: 'nope', locked: false }, { id: 'y', hex: '#abc', locked: true }] as ColorEntry[] }], []);
    const { paletas } = parseBackup(JSON.stringify(raw));
    expect(paletas[0].colors.map((c) => c.hex)).toEqual(['#AABBCC']);
  });
  it('no duplica ni sobrescribe sin preguntar', () => {
    const changed = { ...a, colors: [entry('#0000FF')] };
    const plan = planImport([a, changed, b], [a]);
    expect(plan.map((p) => p.kind)).toEqual(['igual', 'conflicto', 'nueva']);
    // Sin decisión, el conflicto se omite.
    expect(resolveImport(plan, {}, [], new Set()).write.map((p) => p.name)).toEqual(['B']);
    const both = resolveImport(plan, { [a.id]: 'ambas' }, [v], new Set()).write;
    expect(both).toHaveLength(2);
    expect(both[0].id).not.toBe(a.id);
    expect(resolveImport(plan, { [a.id]: 'reemplazar' }, [], new Set()).write[0].id).toBe(a.id);
  });
});
