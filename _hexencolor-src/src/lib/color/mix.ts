import * as spectral from 'spectral.js';
import {
  hexToRgb,
  hslToRgb,
  labToRgb,
  lchToRgb,
  linearToSrgb,
  normHue,
  oklabToRgb,
  rgbToHex,
  rgbToHsl,
  rgbToLab,
  rgbToLch,
  rgbToOklab,
  srgbToLinear,
} from './convert';

export type MixMode = 'rgb' | 'hsl' | 'lab' | 'lch' | 'pintura' | 'luz' | 'oklab';

export const MIX_MODES: { id: MixMode; nombre: string }[] = [
  { id: 'rgb', nombre: 'RGB' },
  { id: 'hsl', nombre: 'HSL' },
  { id: 'lab', nombre: 'LAB' },
  { id: 'lch', nombre: 'LCH' },
  { id: 'pintura', nombre: 'Pintura' },
  { id: 'luz', nombre: 'Luz' },
  { id: 'oklab', nombre: 'OKLab' },
];

export type MixInput = { hex: string; amount: number }; // amount 0–100

const avg = (vals: number[], w: number[]) => vals.reduce((s, v, i) => s + v * w[i], 0);

/** Promedio circular del tono; los pesos con `hasHue` falso no aportan tono. Null si nadie aporta. */
function circularHue(hues: number[], w: number[], hasHue: boolean[]): number | null {
  let x = 0, y = 0, tot = 0;
  hues.forEach((h, i) => {
    if (!hasHue[i] || w[i] === 0) return;
    const r = (h * Math.PI) / 180;
    x += Math.cos(r) * w[i];
    y += Math.sin(r) * w[i];
    tot += w[i];
  });
  if (tot === 0 || Math.hypot(x, y) < 1e-9) return null;
  return normHue((Math.atan2(y, x) * 180) / Math.PI);
}

/** Mezcla dos o más colores. Devuelve null si todas las cantidades son 0. */
export function mixColors(inputs: MixInput[], mode: MixMode = 'rgb'): string | null {
  const items = inputs.filter((i) => i.amount > 0);
  const total = items.reduce((s, i) => s + i.amount, 0);
  if (!items.length || total === 0) return null;
  const w = items.map((i) => i.amount / total);
  const rgbs = items.map((i) => hexToRgb(i.hex));

  switch (mode) {
    case 'rgb':
      return rgbToHex({ r: avg(rgbs.map((c) => c.r), w), g: avg(rgbs.map((c) => c.g), w), b: avg(rgbs.map((c) => c.b), w) });
    case 'luz': {
      const lin = (k: 'r' | 'g' | 'b') => linearToSrgb(avg(rgbs.map((c) => srgbToLinear(c[k])), w));
      return rgbToHex({ r: lin('r'), g: lin('g'), b: lin('b') });
    }
    case 'hsl': {
      const hs = rgbs.map(rgbToHsl);
      const hasHue = hs.map((c) => c.s > 1e-6 && c.l > 0 && c.l < 1);
      const h = circularHue(hs.map((c) => c.h), w, hasHue);
      return rgbToHex(hslToRgb({ h: h ?? 0, s: h === null ? 0 : avg(hs.map((c) => c.s), w), l: avg(hs.map((c) => c.l), w) }));
    }
    case 'lab': {
      const ls = rgbs.map(rgbToLab);
      return rgbToHex(labToRgb({ l: avg(ls.map((c) => c.l), w), a: avg(ls.map((c) => c.a), w), b: avg(ls.map((c) => c.b), w) }));
    }
    case 'lch': {
      const ls = rgbs.map(rgbToLch);
      const h = circularHue(ls.map((c) => c.h), w, ls.map((c) => c.c > 0.5));
      return rgbToHex(lchToRgb({ l: avg(ls.map((c) => c.l), w), c: h === null ? 0 : avg(ls.map((c) => c.c), w), h: h ?? 0 }));
    }
    case 'oklab': {
      const ls = rgbs.map(rgbToOklab);
      return rgbToHex(oklabToRgb({ l: avg(ls.map((c) => c.l), w), a: avg(ls.map((c) => c.a), w), b: avg(ls.map((c) => c.b), w) }));
    }
    case 'pintura': {
      if (items.length === 1) return items[0].hex.toUpperCase();
      const mixed = spectral.mix(...items.map((i, k) => [new spectral.Color(i.hex), w[k]] as [spectral.Color, number]));
      return mixed.toString().toUpperCase();
    }
  }
}

/** Pasos intermedios entre dos colores, extremos excluidos. */
export function mixSteps(a: string, b: string, mode: MixMode, n = 5): string[] {
  return Array.from({ length: n }, (_, i) => {
    const t = (i + 1) / (n + 1);
    return mixColors([{ hex: a, amount: 1 - t }, { hex: b, amount: t }], mode)!;
  });
}
