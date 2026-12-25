import { hexToRgb, normalizeHex, rgbToHsl, rgbToLab, rgbToLch, type Lab } from './convert';
import { deltaE2000 } from './deltaE';

export type NamedColor = { name: string; hex: string };
export type IndexedName = NamedColor & { lab: Lab };
export type NameMatch = { name: string; hex: string; exact: boolean; distance: number };

export type NameIndex = { byL: IndexedName[]; exact: Map<string, IndexedName> };

/** Precalcula Lab de toda la lista (una vez al cargarla) y la ordena por luminosidad. */
export function indexNames(list: NamedColor[]): NameIndex {
  const byL = list.map((c) => ({ name: c.name, hex: c.hex.toUpperCase(), lab: rgbToLab(hexToRgb(c.hex)) }));
  byL.sort((a, b) => a.lab.l - b.lab.l);
  const exact = new Map<string, IndexedName>();
  for (const c of byL) if (!exact.has(c.hex)) exact.set(c.hex, c);
  return { byL, exact };
}

// CIEDE2000 >= |ΔL| / SL y SL <= 1.75 (máximo en L = 0 o 100): sirve de cota para cortar la búsqueda.
const SL_MAX = 1.75;

/** Nombre más cercano por CIEDE2000. Recorre desde la luminosidad del color hacia afuera. */
export function nearestName(hex: string, index: NameIndex): NameMatch | null {
  const h = normalizeHex(hex);
  const { byL, exact } = index;
  if (!h || !byL.length) return null;
  const hit = exact.get(h);
  if (hit) return { name: hit.name, hex: hit.hex, exact: true, distance: 0 };
  const lab = rgbToLab(hexToRgb(h));
  let lo = 0, hi = byL.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (byL[mid].lab.l < lab.l) lo = mid + 1;
    else hi = mid;
  }
  let best = byL[Math.min(lo, byL.length - 1)], bestD = Infinity;
  let i = lo - 1, j = lo;
  while (i >= 0 || j < byL.length) {
    const dI = i >= 0 ? lab.l - byL[i].lab.l : Infinity;
    const dJ = j < byL.length ? byL[j].lab.l - lab.l : Infinity;
    const useJ = dJ <= dI;
    const dl = useJ ? dJ : dI;
    if (dl / SL_MAX > bestD) break;
    const c = useJ ? byL[j++] : byL[i--];
    const d = deltaE2000(lab, c.lab);
    if (d < bestD) {
      bestD = d;
      best = c;
    }
  }
  return { name: best.name, hex: best.hex, exact: false, distance: bestD };
}

/** Familia del color en español, por tono, croma y luminosidad. */
export function familyEs(hex: string): string {
  const rgb = hexToRgb(hex);
  const { l, c } = rgbToLch(rgb);
  const { h, s } = rgbToHsl(rgb);
  if (l < 12 && c < 15) return 'Negro';
  if (c < 8 || s < 0.08) return l > 92 ? 'Blanco' : 'Gris';
  if (l > 95 && c < 12) return 'Blanco';
  if (h >= 15 && h < 45 && l < 45) return 'Marrón';
  if (h >= 45 && h < 65 && l < 35) return 'Oliva';
  if (h < 12 || h >= 345) return l > 75 ? 'Rosa' : 'Rojo';
  if (h < 40) return 'Naranja';
  if (h < 65) return 'Amarillo';
  if (h < 160) return 'Verde';
  if (h < 195) return 'Cian';
  if (h < 250) return 'Azul';
  if (h < 290) return 'Violeta';
  if (h < 330) return 'Magenta';
  return 'Rosa';
}
