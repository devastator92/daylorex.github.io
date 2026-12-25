import { rgbToHex, rgbToLab } from '../color/convert';

export type Extracted = { hex: string; pct: number };

/** Máximo de píxeles que se analizan; más allá se toma una muestra regular (sin promediar). */
export const MAX_SAMPLES = 300_000;

/** Cuenta los colores exactos de un buffer RGBA, ignorando píxeles casi transparentes. */
export function histogram(data: Uint8ClampedArray | Uint8Array, maxSamples = MAX_SAMPLES) {
  const total = data.length / 4;
  const step = Math.max(1, Math.floor(total / maxSamples));
  const counts = new Map<number, number>();
  for (let i = 0; i < total; i += step) {
    const o = i * 4;
    if (data[o + 3] < 128) continue;
    const key = (data[o] << 16) | (data[o + 1] << 8) | data[o + 2];
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}

const keyHex = (k: number) => rgbToHex({ r: (k >> 16) & 255, g: (k >> 8) & 255, b: k & 255 });

/**
 * Colores principales por agrupamiento (k-means) en CIE-Lab.
 * - Cada resultado es un color que existe en la imagen: el miembro más representativo del grupo, nunca un promedio.
 * - Las semillas se eligen por el punto más lejano, así un acento pequeño pero distinto obtiene su propio grupo.
 *   Se descartan como semilla los colores sueltos (< 0,05 % de la muestra), que en fotos son ruido o bordes.
 */
export function extractColors(counts: Map<number, number>, k: number): Extracted[] {
  const keys = [...counts.keys()];
  const w = keys.map((key) => counts.get(key)!);
  const total = w.reduce((a, b) => a + b, 0);
  if (!total) return [];
  const labs = keys.map((key) => {
    const l = rgbToLab({ r: (key >> 16) & 255, g: (key >> 8) & 255, b: key & 255 });
    return [l.l, l.a, l.b] as const;
  });
  const n = keys.length;
  if (n <= k) {
    return keys.map((key, i) => ({ hex: keyHex(key), pct: w[i] / total })).sort((a, b) => b.pct - a.pct);
  }
  const d2 = (i: number, c: readonly number[]) => (labs[i][0] - c[0]) ** 2 + (labs[i][1] - c[1]) ** 2 + (labs[i][2] - c[2]) ** 2;

  // Semillas
  const minW = total * 0.0005;
  let cand = keys.map((_, i) => i).filter((i) => w[i] >= minW);
  if (cand.length < k) cand = keys.map((_, i) => i);
  let first = cand[0];
  for (const i of cand) if (w[i] > w[first]) first = i;
  const centers: number[][] = [[...labs[first]]];
  const minD = new Float64Array(n).fill(Infinity);
  while (centers.length < k) {
    const c = centers[centers.length - 1];
    let best = -1;
    for (const i of cand) {
      minD[i] = Math.min(minD[i], d2(i, c));
      if (best < 0 || minD[i] > minD[best]) best = i;
    }
    if (best < 0 || minD[best] === 0) break;
    centers.push([...labs[best]]);
  }

  // Lloyd ponderado
  const assign = new Int32Array(n);
  for (let it = 0; it < 12; it++) {
    let moved = false;
    for (let i = 0; i < n; i++) {
      let bi = 0;
      let bd = Infinity;
      for (let c = 0; c < centers.length; c++) {
        const d = d2(i, centers[c]);
        if (d < bd) (bd = d), (bi = c);
      }
      if (assign[i] !== bi) (assign[i] = bi), (moved = true);
    }
    const sum = centers.map(() => [0, 0, 0, 0]);
    for (let i = 0; i < n; i++) {
      const s = sum[assign[i]];
      s[0] += labs[i][0] * w[i];
      s[1] += labs[i][1] * w[i];
      s[2] += labs[i][2] * w[i];
      s[3] += w[i];
    }
    sum.forEach((s, c) => s[3] && (centers[c] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]));
    if (!moved && it > 0) break;
  }

  // Representante exacto: frecuente y cercano al centro del grupo.
  const best = centers.map(() => ({ i: -1, score: -1, weight: 0 }));
  for (let i = 0; i < n; i++) {
    const b = best[assign[i]];
    b.weight += w[i];
    const score = w[i] / (1 + d2(i, centers[assign[i]]) / 100);
    if (score > b.score) (b.score = score), (b.i = i);
  }
  return best
    .filter((b) => b.i >= 0)
    .map((b) => ({ hex: keyHex(keys[b.i]), pct: b.weight / total }))
    .sort((a, b) => b.pct - a.pct);
}
