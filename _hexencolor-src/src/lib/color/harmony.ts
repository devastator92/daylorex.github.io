import { hexToRgb, hslToRgb, normHue, rgbToHex, rgbToHsl, type RGB } from './convert';

export type Wheel = 'rgb' | 'ryb';
export type HarmonyKind =
  | 'complementaria'
  | 'dividida'
  | 'triadica'
  | 'analoga'
  | 'tetradica'
  | 'cuadrada'
  | 'monocromatica';

export const HARMONIES: { id: HarmonyKind; nombre: string; uso: string; offsets: number[] }[] = [
  { id: 'complementaria', nombre: 'Complementaria', uso: 'Máximo contraste: para destacar un botón o un llamado a la acción.', offsets: [0, 180] },
  { id: 'dividida', nombre: 'Complementaria dividida', uso: 'Contraste fuerte pero menos tenso que la complementaria.', offsets: [0, 150, 210] },
  { id: 'triadica', nombre: 'Triádica', uso: 'Vibrante y equilibrada: ilustraciones, juegos y marcas lúdicas.', offsets: [0, 120, 240] },
  { id: 'analoga', nombre: 'Análoga', uso: 'Armonía tranquila y natural: fondos, paisajes y degradados.', offsets: [-30, 0, 30] },
  { id: 'tetradica', nombre: 'Tetrádica', uso: 'Rica en variedad: elige un dominante y usa el resto como acento.', offsets: [0, 60, 180, 240] },
  { id: 'cuadrada', nombre: 'Cuadrada', uso: 'Cuatro tonos equidistantes: diseños llenos de energía.', offsets: [0, 90, 180, 270] },
  { id: 'monocromatica', nombre: 'Monocromática', uso: 'Un solo tono en varias luces: elegante, sobria y fácil de combinar.', offsets: [] },
];

// Correspondencia aproximada entre el tono RYB (rueda de pintor) y el tono RGB.
const RYB_RGB: [number, number][] = [
  [0, 0],
  [60, 30],
  [120, 60],
  [180, 120],
  [240, 240],
  [300, 275],
  [360, 360],
];

function piecewise(h: number, from: 0 | 1): number {
  const to = from === 0 ? 1 : 0;
  h = normHue(h);
  for (let i = 1; i < RYB_RGB.length; i++) {
    const a = RYB_RGB[i - 1], b = RYB_RGB[i];
    if (h <= b[from]) return a[to] + ((h - a[from]) / (b[from] - a[from])) * (b[to] - a[to]);
  }
  return h;
}
export const rybToRgbHue = (h: number) => normHue(piecewise(h, 0));
export const rgbToRybHue = (h: number) => normHue(piecewise(h, 1));

/** Rota el tono en la rueda elegida, conservando saturación y luminosidad HSL. */
export function rotateHue(hex: string, deg: number, wheel: Wheel = 'rgb'): string {
  const hsl = rgbToHsl(hexToRgb(hex));
  const h = wheel === 'rgb' ? hsl.h + deg : rybToRgbHue(rgbToRybHue(hsl.h) + deg);
  return rgbToHex(hslToRgb({ ...hsl, h }));
}

export function harmony(hex: string, kind: HarmonyKind, wheel: Wheel = 'rgb'): string[] {
  if (kind === 'monocromatica') return monochromatic(hex, 5);
  const def = HARMONIES.find((x) => x.id === kind)!;
  return def.offsets.map((o) => (o === 0 ? hex.toUpperCase() : rotateHue(hex, o, wheel)));
}

/** n luminosidades del mismo tono, incluido el original en su lugar. */
export function monochromatic(hex: string, n = 5): string[] {
  const hsl = rgbToHsl(hexToRgb(hex));
  const out = Array.from({ length: n }, (_, i) => {
    const l = 0.15 + (0.7 * i) / (n - 1);
    return rgbToHex(hslToRgb({ ...hsl, l }));
  });
  const idx = out.reduce((best, _, i) => (Math.abs(0.15 + (0.7 * i) / (n - 1) - hsl.l) < Math.abs(0.15 + (0.7 * best) / (n - 1) - hsl.l) ? i : best), 0);
  out[idx] = hex.toUpperCase();
  return out;
}

const mixRgb = (a: RGB, b: RGB, t: number): RGB => ({
  r: a.r + (b.r - a.r) * t,
  g: a.g + (b.g - a.g) * t,
  b: a.b + (b.b - a.b) * t,
});
const steps = (hex: string, target: RGB, n: number) => {
  const c = hexToRgb(hex);
  return Array.from({ length: n }, (_, i) => rgbToHex(mixRgb(c, target, (i + 1) / (n + 1))));
};

/** Sombras (hacia negro), tintes (hacia blanco) y tonos (hacia gris). */
export const shades = (hex: string, n = 8) => steps(hex, { r: 0, g: 0, b: 0 }, n);
export const tints = (hex: string, n = 8) => steps(hex, { r: 255, g: 255, b: 255 }, n);
export const tones = (hex: string, n = 8) => steps(hex, { r: 128, g: 128, b: 128 }, n);

/** Colores relacionados: mismo tono con otras saturaciones, y vecinos de ±15°. */
export function related(hex: string): string[] {
  const hsl = rgbToHsl(hexToRgb(hex));
  const out = [
    { ...hsl, h: hsl.h - 15 },
    { ...hsl, h: hsl.h + 15 },
    { ...hsl, s: hsl.s * 0.6 },
    { ...hsl, s: Math.min(1, hsl.s * 0.6 + 0.4) },
    { ...hsl, h: hsl.h - 30, l: Math.min(0.9, hsl.l + 0.1) },
    { ...hsl, h: hsl.h + 30, l: Math.max(0.1, hsl.l - 0.1) },
  ].map((c) => rgbToHex(hslToRgb(c)));
  return [...new Set(out)].filter((h) => h !== hex.toUpperCase());
}
