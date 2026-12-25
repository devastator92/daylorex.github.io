import { hexToRgb, rgbToHsl, rgbToOklab } from './convert';

const isNeutral = (hex: string) => {
  const { a, b } = rgbToOklab(hexToRgb(hex));
  return Math.hypot(a, b) < 0.02;
};
export const perceivedLightness = (hex: string) => rgbToOklab(hexToRgb(hex)).l;

/** Clave de orden por tono: neutros primero (de oscuro a claro), luego de rojo a morado. */
export function hueKey(hex: string): [number, number] {
  if (isNeutral(hex)) return [-1, perceivedLightness(hex)];
  return [rgbToHsl(hexToRgb(hex)).h, perceivedLightness(hex)];
}

/** Orden estable que devuelve los índices; así se conservan bloqueos y selección de cada elemento. */
export function sortIndices(hexes: string[], by: 'tono' | 'brillo'): number[] {
  const keys = hexes.map((h) => (by === 'tono' ? hueKey(h) : [perceivedLightness(h), 0]));
  return hexes
    .map((_, i) => i)
    .sort((i, j) => keys[i][0] - keys[j][0] || keys[i][1] - keys[j][1] || i - j);
}
