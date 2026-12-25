import { hexToRgb, rgbToLch } from './convert';
import { contrastRatio } from './contrast';
import { perceivedLightness } from './sort';

export type Temp = 'cálido' | 'frío' | 'neutro';

/** Cálido (rojos, naranjos, amarillos), frío (verdes azulados, azules, violetas) o neutro (poco croma). */
export function warmth(hex: string): Temp {
  const { c, h } = rgbToLch(hexToRgb(hex));
  if (c < 10) return 'neutro';
  return h < 100 || h >= 330 ? 'cálido' : 'frío';
}

export const lightnessBand = (hex: string) => {
  const l = perceivedLightness(hex);
  return l < 0.4 ? 'oscuro' : l > 0.75 ? 'claro' : 'medio';
};

export const saturationBand = (hex: string) => {
  const { c } = rgbToLch(hexToRgb(hex));
  return c < 15 ? 'apagado' : c < 45 ? 'moderado' : 'intenso';
};

/** Parejas cuyos tonos están a 150°–210° (casi opuestos) en la rueda LCH; los neutros no cuentan. */
export function opposingPairs(hexes: string[]): [string, string][] {
  const lch = hexes.map((h) => rgbToLch(hexToRgb(h)));
  const out: [string, string][] = [];
  for (let i = 0; i < hexes.length; i++)
    for (let j = i + 1; j < hexes.length; j++) {
      if (lch[i].c < 15 || lch[j].c < 15) continue;
      const d = Math.abs(lch[i].h - lch[j].h) % 360;
      const diff = d > 180 ? 360 - d : d;
      if (diff >= 150) out.push([hexes[i], hexes[j]]);
    }
  return out;
}

/** Parejas que cumplen AA para texto normal (4.5:1), de mayor a menor contraste. */
export function readablePairs(hexes: string[], min = 4.5) {
  const uniq = [...new Set(hexes)];
  const out: { a: string; b: string; ratio: number }[] = [];
  for (let i = 0; i < uniq.length; i++)
    for (let j = i + 1; j < uniq.length; j++) {
      const ratio = contrastRatio(uniq[i], uniq[j]);
      if (ratio >= min) out.push({ a: uniq[i], b: uniq[j], ratio });
    }
  return out.sort((x, y) => y.ratio - x.ratio);
}

/**
 * Regla 60-30-10: el 60 % para el color más neutro y extremo en luz (fondo),
 * el 30 % para el siguiente y el 10 % para el más intenso (acento).
 * `shift` permite probar otra combinación.
 */
export function rule603010(hexes: string[], shift = 0): { hex: string; share: 60 | 30 | 10 }[] {
  const uniq = [...new Set(hexes)];
  if (uniq.length === 0) return [];
  const chroma = (h: string) => rgbToLch(hexToRgb(h)).c;
  const accent = [...uniq].sort((a, b) => chroma(b) - chroma(a));
  const base = [...uniq].sort((a, b) => score(a) - score(b));
  function score(h: string) {
    const l = perceivedLightness(h);
    return chroma(h) - Math.abs(l - 0.5) * 120; // neutro y muy claro u oscuro primero
  }
  const pick = (list: string[], used: string[], k: number) => {
    const free = list.filter((h) => !used.includes(h));
    return free[k % Math.max(free.length, 1)] ?? list[0];
  };
  const a = pick(base, [], shift);
  const c = pick(accent, [a], Math.floor(shift / uniq.length));
  const b = pick(base, [a, c], shift);
  return [
    { hex: a, share: 60 },
    { hex: b, share: 30 },
    { hex: c, share: 10 },
  ];
}

/** Asigna colores de la paleta a papeles de una interfaz, buscando legibilidad. */
export function assignRoles(hexes: string[], shift = 0) {
  const uniq = [...new Set(hexes)];
  const byL = [...uniq].sort((a, b) => perceivedLightness(a) - perceivedLightness(b));
  const n = byL.length;
  const bg = byL[(n - 1 + shift) % n]; // claro por defecto
  const text = [...uniq].sort((a, b) => contrastRatio(b, bg) - contrastRatio(a, bg))[0] ?? '#000000';
  const accentList = [...uniq].filter((h) => h !== bg && h !== text).sort((a, b) => rgbToLch(hexToRgb(b)).c - rgbToLch(hexToRgb(a)).c);
  const accent = accentList[shift % Math.max(accentList.length, 1)] ?? text;
  const surface = accentList.find((h) => h !== accent) ?? bg;
  const onAccent = contrastRatio('#FFFFFF', accent) >= contrastRatio('#000000', accent) ? '#FFFFFF' : '#000000';
  const onSurface = contrastRatio('#FFFFFF', surface) >= contrastRatio('#000000', surface) ? '#FFFFFF' : '#000000';
  return { bg, text, accent, surface, onAccent, onSurface };
}

/** Iniciales para el logo de ejemplo: hasta dos letras del nombre de la paleta. */
export function initials(name: string): string {
  const words = name.normalize('NFC').split(/[\s\-_]+/).filter(Boolean);
  if (!words.length) return 'HC';
  const letters = words.length === 1 ? words[0].slice(0, 2) : words[0][0] + words[1][0];
  return letters.toUpperCase();
}

/** Asociaciones habituales por familia (en culturas occidentales; cambian según la cultura). */
export const ASSOCIATIONS: Record<string, string> = {
  Rojo: 'energía, pasión, urgencia, alerta. En China se asocia a la suerte y la celebración.',
  Naranja: 'entusiasmo, calidez, creatividad, cercanía.',
  Amarillo: 'optimismo, luz, atención, precaución.',
  Oliva: 'naturaleza, madurez, lo militar, lo orgánico.',
  Verde: 'naturaleza, crecimiento, salud, permiso para avanzar. En algunos países se asocia al islam.',
  Cian: 'frescura, tecnología, agua, limpieza.',
  Azul: 'confianza, calma, seriedad, tecnología.',
  Violeta: 'lujo, misterio, espiritualidad. En Brasil y Tailandia puede asociarse al luto.',
  Magenta: 'audacia, creatividad, lo lúdico.',
  Rosa: 'ternura, juego, dulzura, cuidado.',
  Marrón: 'tierra, madera, estabilidad, lo artesanal.',
  Negro: 'elegancia, poder, formalidad. En muchas culturas occidentales, luto.',
  Blanco: 'pureza, limpieza, espacio. En partes de Asia oriental, luto.',
  Gris: 'neutralidad, equilibrio, sobriedad.',
};

