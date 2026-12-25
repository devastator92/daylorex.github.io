import { describe, expect, it } from 'vitest';
import { expandStops, gradientCss, linearEnds, meshCss, type Gradient } from './gradient';

const g = (patch: Partial<Gradient>): Gradient => ({
  id: 'actual', type: 'lineal', angle: 90, cx: 50, cy: 50, interp: 'oklab',
  stops: [{ id: 'b', hex: '#0000FF', pos: 100 }, { id: 'a', hex: '#FF0000', pos: 0 }], ...patch,
});

describe('degradados', () => {
  it('CSS ordenado por posición, con interpolación', () => {
    expect(gradientCss(g({}))).toBe('linear-gradient(90deg in oklab, #FF0000 0%, #0000FF 100%)');
    expect(gradientCss(g({ interp: 'rgb', type: 'radial', cx: 25 }))).toBe('radial-gradient(circle farthest-corner at 25% 50%, #FF0000 0%, #0000FF 100%)');
    expect(gradientCss(g({ type: 'conico', angle: 45 }))).toBe('conic-gradient(from 45deg at 50% 50% in oklab, #FF0000 0%, #0000FF 100%)');
  });
  it('extremos del lineal como en CSS', () => {
    const h = linearEnds(90, 200, 100);
    expect([h.x0, h.y0, h.x1, h.y1].map((v) => Math.round(v) + 0)).toEqual([0, 50, 200, 50]);
    const e = linearEnds(180, 200, 100);
    expect([e.x0, e.y0, e.x1, e.y1].map((v) => Math.round(v) + 0)).toEqual([100, 0, 100, 100]);
    // 45°: la línea pasa por las esquinas, largo |w·sen| + |h·cos|
    const d = linearEnds(45, 100, 100);
    expect(Math.hypot(d.x1 - d.x0, d.y1 - d.y0)).toBeCloseTo(100 * Math.SQRT2, 6);
  });
  it('OKLab agrega paradas intermedias; RGB las deja igual', () => {
    const s = [{ hex: '#FF0000', pos: 0 }, { hex: '#0000FF', pos: 100 }];
    expect(expandStops(s, 'rgb')).toEqual(s);
    const o = expandStops(s, 'oklab', 4);
    expect(o).toHaveLength(5);
    expect(o[0]).toEqual(s[0]);
    expect(o[4]).toEqual(s[1]);
    expect(o[2].pos).toBe(50);
    expect(o[2].hex).not.toBe('#800080'); // el medio en OKLab no es el promedio RGB
  });
  it('CSS de malla', () => {
    expect(meshCss({ id: 'actual', base: '#111111', points: [{ id: '1', hex: '#FF2D2D', x: 20, y: 30, size: 50 }] })).toBe(
      'background-color: #111111;\nbackground-image:\n  radial-gradient(50% 50% at 20% 30%, rgb(255 45 45) 0%, rgb(255 45 45 / 0) 100%);',
    );
  });
});
