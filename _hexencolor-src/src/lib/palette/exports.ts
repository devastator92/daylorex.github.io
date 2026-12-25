import { strToU8, zipSync } from 'fflate';
import { contrastRatio, formatRatio } from '../color/contrast';
import { channelBases, colorData, hexToRgb, proportions, round } from '../color/convert';
import { formatValues } from '../format';

/** Cada descarga lleva el nombre de cada color: el propio o, si no tiene, el más cercano de la lista. */
export type ExportColor = { hex: string; name: string };

export const CMYK_NOTE = 'CMYK aproximado: conversión directa desde sRGB, sin perfil ICC.';
const sp = (s: string) => s.replace(/\u00a0/g, ' ');
const pct = (v: number) => `${Math.round(v * 100)} %`;

/** Todos los valores de «Datos del color» más el contraste contra blanco y negro. */
export function sheetRow(c: ExportColor) {
  const d = colorData(c.hex);
  const v = formatValues(d);
  const bases = channelBases(c.hex);
  const prop = proportions(c.hex);
  return {
    nombre: c.name,
    hex: d.hex,
    rgb: sp(v.rgb),
    hsl: sp(v.hsl),
    hsv: sp(v.hsv),
    cmyk_aprox: sp(v.cmyk),
    xyz: v.xyz,
    yxy: v.yxy,
    hunter_lab: v.hunter,
    cie_lab: v.lab,
    cie_lch: v.lch,
    web_seguro: v.webSafe,
    temperatura: v.temp,
    binario: bases.map((b) => b.bin).join(' '),
    octal: bases.map((b) => b.oct).join(' '),
    decimal: bases.map((b) => b.dec).join(' '),
    hexadecimal: bases.map((b) => b.hex).join(' '),
    proporcion_rgb: `${pct(prop.rgb.r)}, ${pct(prop.rgb.g)}, ${pct(prop.rgb.b)}`,
    proporcion_cmyk: `${pct(prop.cmyk.c)}, ${pct(prop.cmyk.m)}, ${pct(prop.cmyk.y)}, ${pct(prop.cmyk.k)}`,
    contraste_blanco: `${formatRatio(contrastRatio(d.hex, '#FFFFFF'))}:1`,
    contraste_negro: `${formatRatio(contrastRatio(d.hex, '#000000'))}:1`,
  };
}
type Row = ReturnType<typeof sheetRow>;

const LABELS: Record<keyof Row, string> = {
  nombre: 'Nombre', hex: 'Hex', rgb: 'RGB', hsl: 'HSL', hsv: 'HSV', cmyk_aprox: 'CMYK (aprox.)', xyz: 'XYZ', yxy: 'Yxy',
  hunter_lab: 'Hunter Lab', cie_lab: 'CIE-Lab', cie_lch: 'CIE-LCH', web_seguro: 'Web seguro', temperatura: 'Temperatura aprox.',
  binario: 'Binario (R G B)', octal: 'Octal (R G B)', decimal: 'Decimal (R G B)', hexadecimal: 'Hexadecimal (R G B)',
  proporcion_rgb: 'Proporción RGB', proporcion_cmyk: 'Proporción CMYK', contraste_blanco: 'Contraste con blanco', contraste_negro: 'Contraste con negro',
};

export function toTxt(name: string, colors: ExportColor[]) {
  const blocks = colors.map((c, i) => {
    const r = sheetRow(c);
    return [`${i + 1}. ${r.nombre} (${r.hex})`, ...(Object.keys(LABELS) as (keyof Row)[]).slice(1).map((k) => `   ${LABELS[k]}: ${r[k]}`)].join('\n');
  });
  return `${name}\n${'='.repeat(Math.max(3, name.length))}\n${colors.length} colores · ${CMYK_NOTE}\n\n${blocks.join('\n\n')}\n`;
}

const csvCell = (s: string) => (/[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
export function toCsv(colors: ExportColor[]) {
  const keys = Object.keys(LABELS) as (keyof Row)[];
  return [keys.join(','), ...colors.map((c) => keys.map((k) => csvCell(String(sheetRow(c)[k]))).join(','))].join('\r\n') + '\r\n';
}

/** JSON con la misma forma que se puede importar: {nombre, colores:[{hex, nombre, …}]}. */
export function toJson(name: string, colors: ExportColor[], author?: string) {
  const colores = colors.map((c) => {
    const d = colorData(c.hex);
    return {
      ...sheetRow(c), // incluye hex y nombre
      valores: {
        rgb: d.rgb,
        hsl: { h: round(d.hsl.h, 1), s: round(d.hsl.s, 4), l: round(d.hsl.l, 4) },
        cmyk: { c: round(d.cmyk.c, 4), m: round(d.cmyk.m, 4), y: round(d.cmyk.y, 4), k: round(d.cmyk.k, 4) },
        lab: { l: round(d.lab.l, 2), a: round(d.lab.a, 2), b: round(d.lab.b, 2) },
      },
    };
  });
  return JSON.stringify({ nombre: name, ...(author ? { autor: author } : {}), nota: CMYK_NOTE, colores }, null, 2) + '\n';
}

// ---------- Código ----------

export const varName = (name: string, i: number, used: Set<string>) => {
  let base =
    name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || `color-${i + 1}`;
  if (/^[0-9]/.test(base)) base = `c-${base}`;
  let v = base;
  for (let k = 2; used.has(v); k++) v = `${base}-${k}`;
  used.add(v);
  return v;
};
const named = (colors: ExportColor[]) => {
  const used = new Set<string>();
  return colors.map((c, i) => ({ ...c, v: varName(c.name, i, used) }));
};
const cmt = (s: string) => s.replace(/\*\//g, '* /');

export const toCss = (name: string, colors: ExportColor[]) =>
  `/* ${cmt(name)} · HexenColor */\n:root {\n${named(colors).map((c) => `  --${c.v}: ${c.hex}; /* ${cmt(c.name)} */`).join('\n')}\n}\n`;

export const toScss = (name: string, colors: ExportColor[]) =>
  `// ${name} · HexenColor\n${named(colors).map((c) => `$${c.v}: ${c.hex}; // ${c.name}`).join('\n')}\n\n$paleta: (\n${named(colors).map((c) => `  '${c.v}': $${c.v},`).join('\n')}\n);\n`;

export const toTailwind = (name: string, colors: ExportColor[]) => {
  const n = named(colors);
  return `/* ${cmt(name)} · HexenColor\n   Tailwind 4: pega este bloque en tu CSS. Para Tailwind 3, usa la configuración comentada al final. */\n@theme {\n${n.map((c) => `  --color-${c.v}: ${c.hex}; /* ${cmt(c.name)} */`).join('\n')}\n}\n\n/* Tailwind 3 (tailwind.config.js):\nmodule.exports = {\n  theme: { extend: { colors: {\n${n.map((c) => `    '${c.v}': '${c.hex}',`).join('\n')}\n  } } },\n};\n*/\n`;
};

export const toHexList = (colors: ExportColor[]) => colors.map((c) => `${c.hex} ${c.name}`).join('\n') + '\n';

// ---------- Krita (.kpl) ----------

const xmlEsc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const unit = (v: number) => String(round(v / 255, 6));
const KPL_COLUMNS = 8;
const SRGB_PROFILE = 'sRGB-elle-V2-srgbtrc.icc';

export function kplColorset(name: string, colors: ExportColor[]) {
  const entries = colors.map((c, i) => {
    const { r, g, b } = hexToRgb(c.hex);
    return ` <ColorSetEntry name="${xmlEsc(c.name)}" id="${c.hex}" spot="false" bitdepth="U8">\n  <RGB r="${unit(r)}" g="${unit(g)}" b="${unit(b)}" space="${SRGB_PROFILE}"/>\n  <Position row="${Math.floor(i / KPL_COLUMNS)}" column="${i % KPL_COLUMNS}"/>\n </ColorSetEntry>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<ColorSet version="2.0" name="${xmlEsc(name)}" comment="HexenColor" columns="${KPL_COLUMNS}" rows="${Math.max(1, Math.ceil(colors.length / KPL_COLUMNS))}" readonly="false">\n${entries.join('\n')}\n</ColorSet>\n`;
}

/** ZIP con mimetype primero y sin comprimir, colorset.xml (versión 2.0) y profiles.xml. */
export function toKpl(name: string, colors: ExportColor[]): Uint8Array {
  const profiles = `<?xml version="1.0" encoding="UTF-8"?>\n<Profiles>\n <Profile filename="${SRGB_PROFILE}" name="${SRGB_PROFILE}" colorModelId="RGBA" colorDepthId="U8"/>\n</Profiles>\n`;
  return zipSync({
    mimetype: [strToU8('application/x-krita-palette'), { level: 0 }],
    'colorset.xml': strToU8(kplColorset(name, colors)),
    'profiles.xml': strToU8(profiles),
  });
}

// ---------- Enlace para compartir ----------

export const SHARE_MAX_CHARS = 24_000;
export const SHARE_MAX_COLORS = 300;
const b64url = (bytes: Uint8Array) => {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

export function encodeShare(name: string, colors: { hex: string; name?: string }[], author?: string) {
  const data = { v: 1, n: name, ...(author ? { a: author } : {}), c: colors.slice(0, SHARE_MAX_COLORS).map((c) => (c.name ? [c.hex.slice(1), c.name] : [c.hex.slice(1)])) };
  return b64url(new TextEncoder().encode(JSON.stringify(data)));
}

/** Lee lo que viene después de #/p/. Valida y limita todo; devuelve null si no es válido. */
export function decodeShare(raw: string): { name: string; author?: string; colors: { hex: string; name?: string }[] } | null {
  if (!raw || raw.length > SHARE_MAX_CHARS || !/^[A-Za-z0-9_-]+$/.test(raw)) return null;
  try {
    const bin = atob(raw.replace(/-/g, '+').replace(/_/g, '/'));
    const data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bin, (ch) => ch.charCodeAt(0))));
    if (data?.v !== 1 || !Array.isArray(data.c)) return null;
    const text = (v: unknown) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, 80) || undefined : undefined);
    const colors = (data.c as unknown[])
      .slice(0, SHARE_MAX_COLORS)
      .filter((c): c is [string, string?] => Array.isArray(c) && typeof c[0] === 'string' && /^[0-9A-Fa-f]{6}$/.test(c[0]))
      .map((c) => ({ hex: '#' + c[0].toUpperCase(), name: text(c[1]) }));
    if (!colors.length) return null;
    return { name: text(data.n) ?? 'Paleta compartida', author: text(data.a), colors };
  } catch {
    return null;
  }
}
