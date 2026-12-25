import { hexToRgb, hslToRgb, luminance, rgbToHex, rgbToHsl } from './convert';

/** Relación de contraste WCAG 2 (1–21). */
export function contrastRatio(fg: string, bg: string): number {
  const a = luminance(fg), b = luminance(bg);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

export type WcagResult = {
  ratio: number;
  aaNormal: boolean; // 4.5
  aaLarge: boolean; // 3
  aaaNormal: boolean; // 7
  aaaLarge: boolean; // 4.5
  nonText: boolean; // 3 (íconos y bordes, 1.4.11)
};

export function wcag(fg: string, bg: string): WcagResult {
  const ratio = contrastRatio(fg, bg);
  return {
    ratio,
    aaNormal: ratio >= 4.5,
    aaLarge: ratio >= 3,
    aaaNormal: ratio >= 7,
    aaaLarge: ratio >= 4.5,
    nonText: ratio >= 3,
  };
}

/** Recorta (no redondea) a 2 decimales para no mostrar "4.50" cuando es 4.497. */
export const formatRatio = (r: number) => (Math.floor(r * 100) / 100).toFixed(2);

/**
 * Ajusta solo la luminosidad HSL del texto para llegar a `target` contra `bg`,
 * con el menor cambio posible. Devuelve null si ni el negro ni el blanco con ese tono lo logran.
 */
export function adjustTextLightness(fg: string, bg: string, target: number): string | null {
  if (contrastRatio(fg, bg) >= target) return fg.toUpperCase();
  const { h, s, l } = rgbToHsl(hexToRgb(fg));
  const at = (L: number) => rgbToHex(hslToRgb({ h, s, l: L }));
  const ok = (L: number) => contrastRatio(at(L), bg) >= target;

  // La luminancia crece con L (a tono y saturación fijos): búsqueda binaria en cada dirección.
  const search = (from: number, to: number): number | null => {
    if (!ok(to)) return null;
    let lo = from, hi = to; // lo falla, hi cumple
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2;
      if (ok(mid)) hi = mid;
      else lo = mid;
    }
    return hi;
  };
  const up = search(l, 1), down = search(l, 0);
  const options = [up, down].filter((v): v is number => v !== null);
  if (!options.length) return null;
  const best = options.reduce((a, b) => (Math.abs(a - l) <= Math.abs(b - l) ? a : b));
  return at(best);
}
