// Conversiones de color puras. sRGB con iluminante D65 y observador 2°.

export type RGB = { r: number; g: number; b: number }; // 0–255
export type HSL = { h: number; s: number; l: number }; // h 0–360, s/l 0–1
export type HSV = { h: number; s: number; v: number }; // h 0–360, s/v 0–1
export type CMYK = { c: number; m: number; y: number; k: number }; // 0–1
export type XYZ = { x: number; y: number; z: number }; // 0–100
export type Yxy = { Y: number; x: number; y: number };
export type Lab = { l: number; a: number; b: number }; // CIE-Lab y Hunter Lab
export type LCH = { l: number; c: number; h: number };
export type OKLab = { l: number; a: number; b: number }; // l 0–1

export const WHITE_D65: XYZ = { x: 95.047, y: 100, z: 108.883 };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const round = (v: number, d = 0) => {
  const f = 10 ** d;
  const r = Math.round(v * f + (v >= 0 ? 1e-9 : -1e-9)) / f;
  return Object.is(r, -0) ? 0 : r;
};
export const normHue = (h: number) => ((h % 360) + 360) % 360;

/** Acepta "#abc", "abc", "#aabbcc" o "aabbcc". Devuelve "#AABBCC" o null. */
export function normalizeHex(input: string): string | null {
  const s = input.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(s)) return ('#' + [...s].map((c) => c + c).join('')).toUpperCase();
  if (/^[0-9a-f]{6}$/i.test(s)) return ('#' + s).toUpperCase();
  return null;
}

export function hexToRgb(hex: string): RGB {
  const n = normalizeHex(hex);
  if (!n) throw new Error(`Hex no válido: ${hex}`);
  const v = parseInt(n.slice(1), 16);
  return { r: (v >> 16) & 255, g: (v >> 8) & 255, b: v & 255 };
}

export function rgbToHex({ r, g, b }: RGB): string {
  const h = (v: number) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0');
  return ('#' + h(r) + h(g) + h(b)).toUpperCase();
}

export function rgbToHsl({ r, g, b }: RGB): HSL {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  const l = (max + min) / 2;
  if (d === 0) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: normHue(h * 60), s, l };
}

export function hslToRgb({ h, s, l }: HSL): RGB {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const hp = normHue(h) / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  const [r1, g1, b1] =
    hp < 1 ? [c, x, 0] : hp < 2 ? [x, c, 0] : hp < 3 ? [0, c, x] : hp < 4 ? [0, x, c] : hp < 5 ? [x, 0, c] : [c, 0, x];
  const m = l - c / 2;
  return { r: (r1 + m) * 255, g: (g1 + m) * 255, b: (b1 + m) * 255 };
}

export function rgbToHsv({ r, g, b }: RGB): HSV {
  const { h } = rgbToHsl({ r, g, b });
  const max = Math.max(r, g, b) / 255, min = Math.min(r, g, b) / 255;
  return { h, s: max === 0 ? 0 : (max - min) / max, v: max };
}

export function hsvToRgb({ h, s, v }: HSV): RGB {
  const l = v * (1 - s / 2);
  const sl = l === 0 || l === 1 ? 0 : (v - l) / Math.min(l, 1 - l);
  return hslToRgb({ h, s: sl, l });
}

/** CMYK ingenuo, sin perfil ICC: es una aproximación. */
export function rgbToCmyk({ r, g, b }: RGB): CMYK {
  const k = 1 - Math.max(r, g, b) / 255;
  if (k >= 1) return { c: 0, m: 0, y: 0, k: 1 };
  const f = (v: number) => (1 - v / 255 - k) / (1 - k);
  return { c: f(r), m: f(g), y: f(b), k };
}

export function cmykToRgb({ c, m, y, k }: CMYK): RGB {
  return { r: 255 * (1 - c) * (1 - k), g: 255 * (1 - m) * (1 - k), b: 255 * (1 - y) * (1 - k) };
}

export const srgbToLinear = (v: number) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
export const linearToSrgb = (c: number) =>
  255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.max(c, 0) ** (1 / 2.4) - 0.055);

export function rgbToXyz({ r, g, b }: RGB): XYZ {
  const R = srgbToLinear(r), G = srgbToLinear(g), B = srgbToLinear(b);
  return {
    x: (0.4124564 * R + 0.3575761 * G + 0.1804375 * B) * 100,
    y: (0.2126729 * R + 0.7151522 * G + 0.072175 * B) * 100,
    z: (0.0193339 * R + 0.119192 * G + 0.9503041 * B) * 100,
  };
}

export function xyzToRgb({ x, y, z }: XYZ): RGB {
  x /= 100; y /= 100; z /= 100;
  return {
    r: linearToSrgb(3.2404542 * x - 1.5371385 * y - 0.4985314 * z),
    g: linearToSrgb(-0.969266 * x + 1.8760108 * y + 0.041556 * z),
    b: linearToSrgb(0.0556434 * x - 0.2040259 * y + 1.0572252 * z),
  };
}

export function xyzToYxy({ x, y, z }: XYZ): Yxy {
  const sum = x + y + z;
  if (sum === 0) return { Y: 0, x: 0.3127, y: 0.329 }; // cromaticidad del blanco D65
  return { Y: y, x: x / sum, y: y / sum };
}

export function xyzToHunterLab({ x, y, z }: XYZ, w: XYZ = WHITE_D65): Lab {
  const yr = y / w.y;
  if (yr === 0) return { l: 0, a: 0, b: 0 };
  const ka = (175 / 198.04) * (w.x + w.y);
  const kb = (70 / 218.11) * (w.y + w.z);
  const sq = Math.sqrt(yr);
  return { l: 100 * sq, a: (ka * (x / w.x - yr)) / sq, b: (kb * (yr - z / w.z)) / sq };
}

const LAB_E = 216 / 24389, LAB_K = 24389 / 27;

export function xyzToLab({ x, y, z }: XYZ, w: XYZ = WHITE_D65): Lab {
  const f = (t: number) => (t > LAB_E ? Math.cbrt(t) : (LAB_K * t + 16) / 116);
  const fx = f(x / w.x), fy = f(y / w.y), fz = f(z / w.z);
  return { l: 116 * fy - 16, a: 500 * (fx - fy), b: 200 * (fy - fz) };
}

export function labToXyz({ l, a, b }: Lab, w: XYZ = WHITE_D65): XYZ {
  const fy = (l + 16) / 116, fx = fy + a / 500, fz = fy - b / 200;
  const inv = (f: number) => (f ** 3 > LAB_E ? f ** 3 : (116 * f - 16) / LAB_K);
  const yr = l > LAB_K * LAB_E ? fy ** 3 : l / LAB_K;
  return { x: inv(fx) * w.x, y: yr * w.y, z: inv(fz) * w.z };
}

export function labToLch({ l, a, b }: Lab): LCH {
  return { l, c: Math.hypot(a, b), h: normHue((Math.atan2(b, a) * 180) / Math.PI) };
}

export function lchToLab({ l, c, h }: LCH): Lab {
  const r = (h * Math.PI) / 180;
  return { l, a: c * Math.cos(r), b: c * Math.sin(r) };
}

export const rgbToLab = (rgb: RGB) => xyzToLab(rgbToXyz(rgb));
export const labToRgb = (lab: Lab) => xyzToRgb(labToXyz(lab));
export const rgbToLch = (rgb: RGB) => labToLch(rgbToLab(rgb));
export const lchToRgb = (lch: LCH) => labToRgb(lchToLab(lch));

export function rgbToOklab({ r, g, b }: RGB): OKLab {
  const R = srgbToLinear(r), G = srgbToLinear(g), B = srgbToLinear(b);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return {
    l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  };
}

/** Devuelve RGB lineal (0–1, puede salir de rango) para revisar la gama. */
export function oklabToLinear({ l, a, b }: OKLab): [number, number, number] {
  const L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S,
    -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S,
    -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S,
  ];
}

export function oklabToRgb(lab: OKLab): RGB {
  const [r, g, b] = oklabToLinear(lab);
  return { r: linearToSrgb(r), g: linearToSrgb(g), b: linearToSrgb(b) };
}

/** Redondea cada canal al múltiplo de 51 más cercano (paleta web segura de 216 colores). */
export function webSafe(hex: string): string {
  const { r, g, b } = hexToRgb(hex);
  const s = (v: number) => Math.round(v / 51) * 51;
  return rgbToHex({ r: s(r), g: s(g), b: s(b) });
}

/** Temperatura correlacionada aproximada (McCamy), limitada a 1.000–40.000 K. null en negro puro. */
export function colorTemperature(hex: string): number | null {
  const rgb = hexToRgb(hex);
  if (rgb.r === 0 && rgb.g === 0 && rgb.b === 0) return null;
  const { x, y } = xyzToYxy(rgbToXyz(rgb));
  const den = 0.1858 - y;
  if (Math.abs(den) < 1e-9) return 40000;
  const n = (x - 0.332) / den;
  const cct = 449 * n ** 3 + 3525 * n ** 2 + 6823.3 * n + 5520.33;
  return Math.round(clamp(cct, 1000, 40000));
}

/** Luminancia relativa WCAG 2. */
export function luminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
}

export function channelBases(hex: string) {
  const { r, g, b } = hexToRgb(hex);
  return (
    [
      ['R', r],
      ['G', g],
      ['B', b],
    ] as const
  ).map(([ch, v]) => ({
    channel: ch,
    bin: v.toString(2).padStart(8, '0'),
    oct: v.toString(8),
    dec: String(v),
    hex: v.toString(16).toUpperCase().padStart(2, '0'),
  }));
}

/** Proporción de cada canal sobre el total (0–1). */
export function proportions(hex: string) {
  const rgb = hexToRgb(hex);
  const cmyk = rgbToCmyk(rgb);
  const sr = rgb.r + rgb.g + rgb.b, sc = cmyk.c + cmyk.m + cmyk.y + cmyk.k;
  return {
    rgb: sr === 0 ? { r: 0, g: 0, b: 0 } : { r: rgb.r / sr, g: rgb.g / sr, b: rgb.b / sr },
    cmyk: sc === 0 ? { c: 0, m: 0, y: 0, k: 0 } : { c: cmyk.c / sc, m: cmyk.m / sc, y: cmyk.y / sc, k: cmyk.k / sc },
  };
}

/** Todos los valores de "Datos del color" para un hex. */
export function colorData(hex: string) {
  const h = normalizeHex(hex);
  if (!h) throw new Error(`Hex no válido: ${hex}`);
  const rgb = hexToRgb(h);
  const xyz = rgbToXyz(rgb);
  const lab = xyzToLab(xyz);
  return {
    hex: h,
    rgb,
    hsl: rgbToHsl(rgb),
    hsv: rgbToHsv(rgb),
    cmyk: rgbToCmyk(rgb),
    xyz,
    yxy: xyzToYxy(xyz),
    hunterLab: xyzToHunterLab(xyz),
    lab,
    lch: labToLch(lab),
    oklab: rgbToOklab(rgb),
    webSafe: webSafe(h),
    temperature: colorTemperature(h),
    luminance: luminance(h),
  };
}
export type ColorData = ReturnType<typeof colorData>;
