import { hexToRgb, normalizeHex, rgbToHsl, rgbToLab, rgbToLch, type Lab } from './convert';
import { deltaE2000 } from './deltaE';

export type NamedColor = { name: string; hex: string };
export type IndexedName = NamedColor & { lab: Lab };
export type NameMatch = { name: string; hex: string; exact: boolean; distance: number };

/** Precalcula Lab de toda la lista (se hace una vez al cargarla). */
export function indexNames(list: NamedColor[]): IndexedName[] {
  return list.map((c) => ({ name: c.name, hex: c.hex.toUpperCase(), lab: rgbToLab(hexToRgb(c.hex)) }));
}

/** Nombre más cercano por CIEDE2000. */
export function nearestName(hex: string, index: IndexedName[]): NameMatch | null {
  const h = normalizeHex(hex);
  if (!h || !index.length) return null;
  const lab = rgbToLab(hexToRgb(h));
  let best = index[0], bestD = Infinity;
  for (const c of index) {
    if (c.hex === h) return { name: c.name, hex: c.hex, exact: true, distance: 0 };
    // Descarte barato antes de CIEDE2000: diferencia grande en L ya supera al mejor.
    if (Math.abs(c.lab.l - lab.l) > bestD * 2.5 + 2) continue;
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
