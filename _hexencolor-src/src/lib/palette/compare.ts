import { hexToRgb, rgbToLab } from '../color/convert';
import { deltaE2000 } from '../color/deltaE';

export type Match = { hex: string; nearest: string | null; distance: number };

/** Compara dos listas de colores: comunes, exclusivos y el más parecido de B para cada color de A. */
export function comparePalettes(a: string[], b: string[]) {
  const A = [...new Set(a)], B = [...new Set(b)];
  const setB = new Set(B), setA = new Set(A);
  const labB = B.map((h) => rgbToLab(hexToRgb(h)));
  const matches: Match[] = A.map((hex) => {
    if (!B.length) return { hex, nearest: null, distance: Infinity };
    const lab = rgbToLab(hexToRgb(hex));
    let best = 0, d = Infinity;
    labB.forEach((l, i) => {
      const x = deltaE2000(lab, l);
      if (x < d) {
        d = x;
        best = i;
      }
    });
    return { hex, nearest: B[best], distance: d };
  });
  return {
    common: A.filter((h) => setB.has(h)),
    onlyA: A.filter((h) => !setB.has(h)),
    onlyB: B.filter((h) => !setA.has(h)),
    matches,
  };
}

/** Descripción breve de una diferencia CIEDE2000. */
export function describeDelta(d: number): string {
  if (d === 0) return 'idéntico';
  if (d < 1) return 'imperceptible';
  if (d < 2.5) return 'muy parecido';
  if (d < 6) return 'parecido';
  if (d < 15) return 'distinto';
  return 'muy distinto';
}
