import { colorData, round, type ColorData } from './color/convert';

const n = (v: number, d = 0) => String(round(v, d));
// Espacio no separable: «59 %» no se parte en dos líneas.
const pct = (v: number) => `${Math.round(v * 100)}\u00a0%`;

export const fmtTemp = (t: number | null) => (t === null ? 'Sin dato' : `${t.toLocaleString('es-CL')} K`);

/** Valores legibles de un color, en el orden de la cuadrícula de información. */
export function formatValues(d: ColorData) {
  return {
    hex: d.hex,
    rgb: `${d.rgb.r}, ${d.rgb.g}, ${d.rgb.b}`,
    hsl: `${n(d.hsl.h)}°, ${pct(d.hsl.s)}, ${pct(d.hsl.l)}`,
    hsv: `${n(d.hsv.h)}°, ${pct(d.hsv.s)}, ${pct(d.hsv.v)}`,
    cmyk: `${pct(d.cmyk.c)}, ${pct(d.cmyk.m)}, ${pct(d.cmyk.y)}, ${pct(d.cmyk.k)}`,
    xyz: `${n(d.xyz.x, 2)}, ${n(d.xyz.y, 2)}, ${n(d.xyz.z, 2)}`,
    yxy: `${n(d.yxy.Y, 2)}, ${n(d.yxy.x, 4)}, ${n(d.yxy.y, 4)}`,
    hunter: `${n(d.hunterLab.l, 2)}, ${n(d.hunterLab.a, 2)}, ${n(d.hunterLab.b, 2)}`,
    lab: `${n(d.lab.l, 2)}, ${n(d.lab.a, 2)}, ${n(d.lab.b, 2)}`,
    lch: `${n(d.lch.l, 2)}, ${n(d.lch.c, 2)}, ${n(d.lch.h, 1)}°`,
    webSafe: d.webSafe,
    temp: fmtTemp(d.temperature),
  };
}

export const valuesOf = (hex: string) => formatValues(colorData(hex));
