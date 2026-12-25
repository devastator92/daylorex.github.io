import { hexToRgb, linearToSrgb, normalizeHex, oklabToLinear, rgbToHex, rgbToOklab, type OKLab } from './convert';

export const RAMP_STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900] as const;
// Luminosidad OKLab objetivo de cada escalón, de claro a oscuro.
const TARGET_L = [0.97, 0.93, 0.87, 0.79, 0.7, 0.61, 0.52, 0.43, 0.34, 0.25];

const inGamut = (lab: OKLab) => oklabToLinear(lab).every((v) => v >= -1e-6 && v <= 1 + 1e-6);

/** Baja el croma (conservando L y tono) hasta que el color quepa en sRGB. */
function toGamutHex(lab: OKLab): string {
  if (inGamut(lab)) return rgbToHex(toRgb(lab));
  let lo = 0, hi = 1;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (inGamut({ l: lab.l, a: lab.a * mid, b: lab.b * mid })) lo = mid;
    else hi = mid;
  }
  return rgbToHex(toRgb({ l: lab.l, a: lab.a * lo, b: lab.b * lo }));
}
const toRgb = (lab: OKLab) => {
  const [r, g, b] = oklabToLinear(lab);
  return { r: linearToSrgb(r), g: linearToSrgb(g), b: linearToSrgb(b) };
};

export type RampStep = { step: (typeof RAMP_STEPS)[number]; hex: string; original: boolean };

/** Diez escalones de claro a oscuro; el original queda intacto en su escalón más cercano. */
export function ramp(hex: string): RampStep[] {
  const orig = normalizeHex(hex)!;
  const o = rgbToOklab(hexToRgb(orig));
  const k = TARGET_L.reduce((best, l, i) => (Math.abs(l - o.l) < Math.abs(TARGET_L[best] - o.l) ? i : best), 0);
  const top = Math.max(TARGET_L[0], o.l + 0.01);
  const bottom = Math.min(TARGET_L[9], o.l - 0.01);

  return RAMP_STEPS.map((step, i) => {
    if (i === k) return { step, hex: orig, original: true };
    let l: number, chroma: number;
    if (i < k) {
      const t = i / k; // 0 en el más claro, 1 en el original
      l = top + (o.l - top) * t;
      chroma = 0.15 + 0.85 * t;
    } else {
      const t = (i - k) / (9 - k);
      l = o.l + (bottom - o.l) * t;
      chroma = 1 - 0.35 * t;
    }
    return { step, hex: toGamutHex({ l, a: o.a * chroma, b: o.b * chroma }), original: false };
  });
}
