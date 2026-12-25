import { unzipSync } from 'fflate';
import { normalizeHex, rgbToHex } from '../color/convert';
import { BACKUP_KIND } from './backup';
import { cleanName } from './model';

/** Lo que se obtiene al leer un archivo de paleta, antes de guardarlo. */
export type ParsedPalette = { name: string; author?: string; format: string; colors: { hex: string; name?: string }[] };

export const MAX_FILE_BYTES = 5 * 1024 * 1024;
export const MAX_IMPORT_COLORS = 1000;

const fail = (msg: string): never => {
  throw new Error(msg);
};
const text = (v: unknown) => (typeof v === 'string' ? cleanName(v) || undefined : undefined);

function finish(format: string, colors: ParsedPalette['colors'], name?: string, author?: string): ParsedPalette {
  const list = colors.slice(0, MAX_IMPORT_COLORS).map((c) => ({ hex: c.hex, name: text(c.name) }));
  if (!list.length) fail('No encontré colores en este archivo. Revisa que sea una paleta en uno de los formatos de la lista.');
  return { format, colors: list, name: text(name) ?? '', author: text(author) };
}

const baseName = (file: string) => file.replace(/\.[^.]+$/, '');
const lines = (t: string) => t.split(/\r?\n/).map((l) => l.trim());
const byte = (s: string) => {
  const n = Number(s);
  return Number.isInteger(n) && n >= 0 && n <= 255 ? n : null;
};
const rgb = (r: string, g: string, b: string) => {
  const [R, G, B] = [byte(r), byte(g), byte(b)];
  return R === null || G === null || B === null ? null : rgbToHex({ r: R, g: G, b: B });
};

// ---------- Formatos de texto ----------

export function parseGpl(t: string): ParsedPalette {
  let name: string | undefined;
  const colors: ParsedPalette['colors'] = [];
  for (const l of lines(t).slice(1)) {
    const m = /^Name:\s*(.*)$/i.exec(l);
    if (m) name = m[1];
    if (!l || l.startsWith('#') || /^(Name|Columns):/i.test(l)) continue;
    const p = /^(\d+)\s+(\d+)\s+(\d+)\s*(.*)$/.exec(l);
    const hex = p && rgb(p[1], p[2], p[3]);
    if (hex) colors.push({ hex, name: p![4] && !/^untitled$/i.test(p![4]) ? p![4] : undefined });
  }
  return finish('GIMP (.gpl)', colors, name);
}

export function parseJascPal(t: string): ParsedPalette {
  const ls = lines(t);
  if (ls[0] !== 'JASC-PAL') fail('No es un archivo JASC-PAL.');
  const colors = ls
    .slice(3)
    .map((l) => l.split(/\s+/))
    .map((p) => (p.length >= 3 ? rgb(p[0], p[1], p[2]) : null))
    .filter((h): h is string => !!h)
    .map((hex) => ({ hex }));
  return finish('JASC-PAL (.pal)', colors);
}

/** Paint.NET: líneas AARRGGBB; las que empiezan con ";" son comentarios. */
export function parsePaintNet(t: string): ParsedPalette {
  const colors = lines(t)
    .filter((l) => l && !l.startsWith(';'))
    .map((l) => /^[0-9a-f]{2}([0-9a-f]{6})$/i.exec(l))
    .filter((m): m is RegExpExecArray => !!m)
    .map((m) => ({ hex: normalizeHex(m[1])! }));
  return finish('Paint.NET (.txt)', colors);
}

const isPaintNet = (t: string) => {
  const ls = lines(t).filter((l) => l && !l.startsWith(';'));
  return ls.length > 0 && ls.every((l) => /^[0-9a-f]{8}$/i.test(l));
};

/** Lista de hex, uno o varios por línea; el texto que sigue a un hex en su línea se toma como nombre. */
export function parseHexText(t: string): ParsedPalette {
  const colors: ParsedPalette['colors'] = [];
  const re = /#([0-9a-f]{6}|[0-9a-f]{3})\b|\b([0-9a-f]{6})\b/gi;
  for (const l of lines(t)) {
    const ms = [...l.matchAll(re)];
    ms.forEach((m) => {
      const rest = ms.length === 1 ? l.slice(m.index! + m[0].length).replace(/^[\s,;:\-–=|]+/, '') : '';
      colors.push({ hex: normalizeHex(m[1] ?? m[2])!, name: rest || undefined });
    });
  }
  return finish('Lista de hex', colors);
}

function csvRows(t: string): string[][] {
  const first = t.split(/\r?\n/, 1)[0];
  const delim = [';', '\t', ','].map((d) => [d, first.split(d).length] as const).sort((a, b) => b[1] - a[1])[0][0];
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (quoted) {
      if (ch === '"' && t[i + 1] === '"') (cell += '"'), i++;
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delim) row.push(cell.trim()), (cell = '');
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && t[i + 1] === '\n') i++;
      row.push(cell.trim()), rows.push(row), (row = []), (cell = '');
    } else cell += ch;
  }
  if (cell || row.length) row.push(cell.trim()), rows.push(row);
  return rows.filter((r) => r.some((c) => c));
}

export function parseCsv(t: string): ParsedPalette {
  const rows = csvRows(t);
  if (!rows.length) fail('El CSV está vacío.');
  const head = rows[0].map((c) => c.toLowerCase());
  const hasHeader = !head.some((c) => normalizeHex(c));
  const col = (re: RegExp) => (hasHeader ? head.findIndex((c) => re.test(c)) : -1);
  const iHex = col(/^(hex|color|código|codigo|#)/);
  const iName = col(/^(nombre|name)$/);
  const [iR, iG, iB] = [col(/^(r|rojo|red)$/), col(/^(g|verde|green)$/), col(/^(b|azul|blue)$/)];
  const colors: ParsedPalette['colors'] = [];
  for (const r of rows.slice(hasHeader ? 1 : 0)) {
    let hex: string | null = null;
    if (iHex >= 0) hex = normalizeHex(r[iHex] ?? '');
    else if (iR >= 0 && iG >= 0 && iB >= 0) hex = rgb(r[iR], r[iG], r[iB]);
    else hex = r.map((c) => normalizeHex(c)).find((h) => h) ?? null;
    if (!hex) continue;
    const name = iName >= 0 ? r[iName] : !hasHeader ? r.find((c) => c && !normalizeHex(c) && isNaN(Number(c))) : undefined;
    colors.push({ hex, name });
  }
  return finish('CSV', colors);
}

/** JSON: la forma de HexenColor/tu prueba ({nombre, colores:[{hex, nombre}]}), la de Lospec ({name, author, colors}) o una lista. */
export function parseJson(t: string): ParsedPalette {
  let data: unknown;
  try {
    data = JSON.parse(t);
  } catch {
    fail('El archivo JSON no se puede leer: revisa que esté completo.');
  }
  const o = (data && typeof data === 'object' ? data : {}) as Record<string, unknown>;
  if (o.tipo === BACKUP_KIND) fail('Este archivo es un respaldo de HexenColor. Restáuralo en Guardadas, sección «Respaldo».');
  const list = Array.isArray(data) ? data : (o.colores ?? o.colors);
  if (!Array.isArray(list)) fail('Este JSON no contiene una lista de colores («colores» o «colors»). Si viene de Lospec, puede que la paleta no exista.');
  const colors: ParsedPalette['colors'] = [];
  for (const c of list as unknown[]) {
    const obj = (c && typeof c === 'object' ? c : {}) as Record<string, unknown>;
    const hex = normalizeHex(typeof c === 'string' ? c : typeof obj.hex === 'string' ? obj.hex : '');
    if (hex) colors.push({ hex, name: (obj.nombre ?? obj.name) as string | undefined });
  }
  return finish('JSON', colors, (o.nombre ?? o.name) as string, (o.autor ?? o.author) as string);
}

// ---------- Krita (.kpl) ----------

const unescapeXml = (s: string) =>
  s.replace(/&(lt|gt|quot|apos|amp);/g, (_, e) => ({ lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' })[e as 'lt']!);
const attr = (tag: string, a: string) => {
  const m = new RegExp(`\\s${a}="([^"]*)"`).exec(tag);
  return m ? unescapeXml(m[1]) : undefined;
};

export function parseKpl(bytes: Uint8Array): ParsedPalette {
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(bytes, { filter: (f) => f.name === 'colorset.xml' });
  } catch {
    return fail('El archivo .kpl está dañado o no es una paleta de Krita.');
  }
  const xml = files['colorset.xml'] && new TextDecoder().decode(files['colorset.xml']);
  if (!xml) fail('El .kpl no trae colorset.xml.');
  const set = /<ColorSet\b[^>]*>/.exec(xml!)?.[0] ?? '';
  const colors: ParsedPalette['colors'] = [];
  for (const m of xml!.matchAll(/<ColorSetEntry\b([^>]*)>([\s\S]*?)<\/ColorSetEntry>/g)) {
    const c = /<(?:sRGB|RGB)\b([^>]*)\/?>/.exec(m[2]);
    if (!c) continue;
    const ch = ['r', 'g', 'b'].map((k) => Number(attr(c[1], k)));
    if (ch.some((v) => !Number.isFinite(v))) continue;
    const name = attr(' ' + m[1], 'name');
    colors.push({ hex: rgbToHex({ r: ch[0] * 255, g: ch[1] * 255, b: ch[2] * 255 }), name });
  }
  return finish('Krita (.kpl)', colors, attr(set, 'name'));
}

// ---------- Detección ----------

/** Lee un archivo de paleta según su contenido y extensión. Lanza un Error en español si no se puede. */
export function parsePaletteFile(fileName: string, bytes: Uint8Array): ParsedPalette {
  if (bytes.length > MAX_FILE_BYTES) fail('El archivo pesa más de 5 MB; no parece una paleta.');
  const ext = fileName.toLowerCase().split('.').pop() ?? '';
  let p: ParsedPalette;
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) p = parseKpl(bytes);
  else {
    const t = new TextDecoder().decode(bytes).replace(/^\uFEFF/, '');
    const s = t.trimStart();
    if (s.startsWith('{') || s.startsWith('[')) p = parseJson(t);
    else if (/^GIMP Palette/.test(s)) p = parseGpl(s);
    else if (/^JASC-PAL/.test(s)) p = parseJascPal(s);
    else if (isPaintNet(s)) p = parsePaintNet(s);
    else if (ext === 'csv') p = parseCsv(s);
    else p = parseHexText(s);
  }
  return { ...p, name: p.name || cleanName(baseName(fileName)) };
}

// ---------- Lospec ----------

export type LospecResult = { slug: string; url: string } | { error: string };

/** Extrae y valida el nombre corto de una paleta de Lospec a partir de un enlace o del nombre mismo. */
export function lospecSlug(input: string): LospecResult {
  const s = input.trim();
  if (!s) return { error: 'Pega el enlace de una paleta de Lospec.' };
  let slug: string;
  if (/^[a-z0-9-]+$/i.test(s)) slug = s;
  else {
    let u: URL;
    try {
      u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    } catch {
      return { error: 'No reconozco ese enlace. Debe verse como https://lospec.com/palette-list/nombre-de-la-paleta' };
    }
    if (!/(^|\.)lospec\.com$/i.test(u.hostname)) return { error: 'Ese enlace no es de Lospec.' };
    const parts = u.pathname.split('/').filter(Boolean);
    if (parts[0] !== 'palette-list') return { error: 'Ese enlace de Lospec no es de una paleta. Abre una paleta y copia su enlace.' };
    if (parts.length < 2 || u.search) return { error: 'Ese enlace es de una lista o búsqueda de paletas, no de una paleta. Abre la paleta que quieras y copia su enlace.' };
    slug = parts[1].replace(/\.(json|hex|gpl|pal|txt|png|ase)$/i, '');
  }
  slug = slug.toLowerCase();
  if (!/^[a-z0-9-]+$/.test(slug) || slug.length > 100) return { error: 'El nombre de la paleta solo puede tener letras, números y guiones.' };
  return { slug, url: `https://lospec.com/palette-list/${slug}.json` };
}
