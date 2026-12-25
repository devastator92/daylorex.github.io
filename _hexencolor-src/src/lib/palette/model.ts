import { hslToRgb, normalizeHex, rgbToHex } from '../color/convert';
import { harmony, monochromatic, type HarmonyKind, type Wheel } from '../color/harmony';
import { sortIndices } from '../color/sort';

export type ColorEntry = {
  id: string;
  hex: string; // "#RRGGBB"
  locked: boolean;
  name?: string; // nombre propio, opcional
  role?: string; // papel en la paleta (por ejemplo "fondo" o "acento")
};

export type Palette = {
  id: string;
  name: string;
  colors: ColorEntry[];
  createdAt: number;
  updatedAt: number;
  saved: boolean;
  author?: string;
  lastEditAt?: number; // para agrupar el historial automático
};

export type Snapshot = { name: string; colors: ColorEntry[] };

export const newId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);

export const MAX_NAME = 80;
export const cleanName = (s: string) => s.replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);

export function createPalette(name = '', hexes: string[] = [], now = Date.now()): Palette {
  return {
    id: newId(),
    name: cleanName(name),
    colors: hexes.map((h) => entry(h)),
    createdAt: now,
    updatedAt: now,
    saved: false,
  };
}

export const entry = (hex: string, extra: Partial<ColorEntry> = {}): ColorEntry => ({
  id: newId(),
  hex: normalizeHex(hex) ?? '#000000',
  locked: false,
  ...extra,
});

export const isBlank = (p: Palette | null | undefined) => !p || (p.colors.length === 0 && !p.name);
export const snapshot = (p: Palette): Snapshot => ({ name: p.name, colors: p.colors.map((c) => ({ ...c })) });

/** Extrae todos los hex de un texto pegado, en orden. 6 dígitos con o sin #; 3 dígitos solo con # (evita leer "bad" o "add"). */
export function parseHexList(text: string): string[] {
  const out: string[] = [];
  const re = /#([0-9a-f]{6}|[0-9a-f]{3})\b|\b([0-9a-f]{6})\b/gi;
  for (const m of text.matchAll(re)) {
    const h = normalizeHex(m[1] ?? m[2]);
    if (h) out.push(h);
  }
  return out;
}

// --- Operaciones puras sobre la lista de colores ---

export const addColors = (colors: ColorEntry[], hexes: string[]) => [...colors, ...hexes.map((h) => entry(h))];

export const updateColor = (colors: ColorEntry[], id: string, patch: Partial<Omit<ColorEntry, 'id'>>) =>
  colors.map((c) => (c.id === id ? { ...c, ...patch, hex: patch.hex ? normalizeHex(patch.hex) ?? c.hex : c.hex } : c));

export const removeColor = (colors: ColorEntry[], id: string) => colors.filter((c) => c.id !== id);

export function moveColor(colors: ColorEntry[], id: string, to: number): ColorEntry[] {
  const from = colors.findIndex((c) => c.id === id);
  if (from < 0) return colors;
  const next = [...colors];
  const [item] = next.splice(from, 1);
  next.splice(Math.max(0, Math.min(to, next.length)), 0, item);
  return next;
}

/** Ordena moviendo las entradas completas: cada una conserva su bloqueo, papel e id (y por lo tanto la selección). */
export function sortColors(colors: ColorEntry[], by: 'tono' | 'brillo' | 'invertir'): ColorEntry[] {
  if (by === 'invertir') return [...colors].reverse();
  return sortIndices(colors.map((c) => c.hex), by).map((i) => colors[i]);
}

/** Color al azar, vivo y legible (saturación 55–95 %, luminosidad 35–70 %). */
export function randomHex(rng: () => number = Math.random): string {
  return rgbToHex(hslToRgb({ h: rng() * 360, s: 0.55 + rng() * 0.4, l: 0.35 + rng() * 0.35 }));
}

/**
 * Genera `count` colores con la armonía elegida. Los colores bloqueados quedan en su posición
 * y el primero de ellos sirve de base. Sin bloqueados, la base es aleatoria.
 */
export function generate(
  colors: ColorEntry[],
  kind: HarmonyKind,
  count: number,
  wheel: Wheel = 'rgb',
  rng: () => number = Math.random,
): ColorEntry[] {
  const locked = colors.filter((c) => c.locked);
  const base = locked[0]?.hex ?? randomHex(rng);
  const n = Math.max(count, 1);
  const seq = kind === 'monocromatica' ? monochromatic(base, Math.max(n, 3)) : expand(harmony(base, kind, wheel), n);
  const pool = seq.filter((h) => !locked.some((c) => c.hex === h));
  const out: ColorEntry[] = [];
  let k = 0;
  for (let i = 0; i < n; i++) {
    const c = colors[i];
    out.push(c?.locked ? c : entry(pool[k++ % Math.max(pool.length, 1)] ?? base));
  }
  // Bloqueados que quedaron fuera de la cantidad pedida: se conservan al final.
  colors.slice(n).forEach((c) => c.locked && out.push(c));
  return out;
}

/** Repite la armonía con variaciones de luz hasta llegar a n colores. */
function expand(hexes: string[], n: number): string[] {
  const out: string[] = [];
  for (let round = 0; out.length < n; round++) {
    for (const h of hexes) {
      if (out.length >= n) break;
      if (round === 0) out.push(h);
      else {
        const shift = Math.ceil(round / 2) * 0.12 * (round % 2 ? 1 : -1);
        out.push(lighten(h, shift));
      }
    }
  }
  return out;
}

function lighten(hex: string, d: number): string {
  const n = normalizeHex(hex)!;
  const v = parseInt(n.slice(1), 16);
  const r = (v >> 16) & 255, g = (v >> 8) & 255, b = v & 255;
  const f = (c: number) => (d > 0 ? c + (255 - c) * d : c * (1 + d));
  return rgbToHex({ r: f(r), g: f(g), b: f(b) });
}
