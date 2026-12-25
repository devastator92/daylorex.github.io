import { describe, expect, it } from 'vitest';
import { namedRamps, rampsToCss, rampsToTailwind } from '../color/rampExport';
import { comparePalettes, describeDelta } from './compare';

const DAIKERU = ['#1E4FFF', '#0C1F66', '#111111', '#FF2D2D', '#00F2FE'];

describe('exportar rampas', () => {
  const r = namedRamps(DAIKERU);
  it('nombres únicos por familia', () => {
    expect(r.map((x) => x.key)).toEqual(['azul', 'azul-2', 'negro', 'rojo', 'cian']);
  });
  it('CSS con 50 variables y el original marcado', () => {
    const css = rampsToCss(r);
    expect(css.match(/--[a-z0-9-]+-\d+: #[0-9A-F]{6};/g)).toHaveLength(50);
    expect(css).toMatch(/--rojo-\d+: #FF2D2D; \/\* original \*\//);
  });
  it('Tailwind 4 y 3', () => {
    const tw = rampsToTailwind(r);
    expect(tw).toContain('@theme {');
    expect(tw).toContain('--color-cian-');
    expect(tw).toContain("'azul-2': {");
  });
});

describe('comparar paletas', () => {
  it('comunes, exclusivos y más parecido', () => {
    const c = comparePalettes(DAIKERU, ['#1E4FFF', '#FF3030', '#FFFFFF']);
    expect(c.common).toEqual(['#1E4FFF']);
    expect(c.onlyA).toEqual(['#0C1F66', '#111111', '#FF2D2D', '#00F2FE']);
    expect(c.onlyB).toEqual(['#FF3030', '#FFFFFF']);
    const red = c.matches.find((m) => m.hex === '#FF2D2D')!;
    expect(red.nearest).toBe('#FF3030');
    expect(describeDelta(red.distance)).toBe('imperceptible');
    expect(c.matches.find((m) => m.hex === '#1E4FFF')!.distance).toBe(0);
  });
  it('contra una paleta vacía', () => {
    expect(comparePalettes(['#000000'], []).matches[0].nearest).toBeNull();
  });
});
