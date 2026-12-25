import { describe, expect, it } from 'vitest';
import { strToU8, zipSync } from 'fflate';
import { hexToRgb } from '../color/convert';
import { extractColors, histogram } from '../image/extract';
import { lospecSlug, parsePaletteFile } from './formats';

const DAIKERU = ['#1E4FFF', '#0C1F66', '#111111', '#FF2D2D', '#00F2FE'];
const CYBERGUM = ['#3A2B3B', '#2D4A54', '#0C7475', '#BC4A9B', '#EB8D9C', '#FFD8BA'];
const file = (name: string, s: string) => parsePaletteFile(name, strToU8(s));

/** Imagen sintética: franjas de colores, con un acento que ocupa cerca del 0,2 % del área. */
function image(w: number, h: number, parts: [string, number][], noise = 0) {
  const data = new Uint8ClampedArray(w * h * 4);
  const total = w * h;
  let i = 0;
  for (const [hex, frac] of parts) {
    const { r, g, b } = hexToRgb(hex);
    const n = Math.round(total * frac);
    for (let k = 0; k < n && i < total; k++, i++) data.set([r, g, b, 255], i * 4);
  }
  // Bordes suavizados: píxeles intermedios dispersos que no deben aparecer como resultado.
  for (let k = 0; k < noise; k++) {
    const p = (k * 7919) % total;
    data.set([(k * 37) % 256, (k * 91) % 256, (k * 53) % 256, 255], p * 4);
  }
  return data;
}

describe('extracción de colores de una imagen', () => {
  it('devuelve los 5 hex exactos de Daikeru CS aunque uno ocupe ~0,2 %', () => {
    const data = image(600, 400, [
      [DAIKERU[0], 0.4],
      [DAIKERU[1], 0.25],
      [DAIKERU[2], 0.2],
      [DAIKERU[3], 0.148],
      [DAIKERU[4], 0.002],
    ], 300);
    const res = extractColors(histogram(data), 5);
    expect(res.map((r) => r.hex).sort()).toEqual([...DAIKERU].sort());
    const accent = res.find((r) => r.hex === '#00F2FE')!;
    expect(accent.pct).toBeGreaterThan(0.001);
    expect(accent.pct).toBeLessThan(0.004);
  });

  it('cada resultado existe en la imagen (sin promedios)', () => {
    const w = 256;
    const data = new Uint8ClampedArray(w * w * 4);
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) data.set([x, y, 128, 255], (y * w + x) * 4);
    const counts = histogram(data);
    const res = extractColors(counts, 6);
    expect(res).toHaveLength(6);
    for (const r of res) {
      const { r: R, g, b } = hexToRgb(r.hex);
      expect(counts.has((R << 16) | (g << 8) | b)).toBe(true);
    }
    expect(res.reduce((a, r) => a + r.pct, 0)).toBeCloseTo(1, 5);
  });

  it('ignora píxeles transparentes', () => {
    const data = new Uint8ClampedArray([255, 0, 0, 255, 0, 255, 0, 0]);
    expect(extractColors(histogram(data), 3)).toEqual([{ hex: '#FF0000', pct: 1 }]);
  });
});

describe('formatos de importación', () => {
  it('JSON de prueba {nombre, colores:[{hex, nombre}]}', () => {
    const p = file('x.json', JSON.stringify({ nombre: 'Prueba', colores: [{ hex: '#ff2d2d', nombre: 'Rojo' }, { hex: '1E4FFF', nombre: 'Azul' }] }));
    expect(p).toMatchObject({ name: 'Prueba', colors: [{ hex: '#FF2D2D', name: 'Rojo' }, { hex: '#1E4FFF', name: 'Azul' }] });
  });

  it('JSON de Lospec cybergum6: orden y autor', () => {
    const p = file('cybergum6.json', JSON.stringify({ name: 'Cybergum 6', author: 'Alguien', colors: CYBERGUM.map((h) => h.slice(1).toLowerCase()) }));
    expect(p.colors.map((c) => c.hex)).toEqual(CYBERGUM);
    expect(p.author).toBe('Alguien');
    expect(p.name).toBe('Cybergum 6');
  });

  it('respaldo y JSON sin colores dan un mensaje claro', () => {
    expect(() => file('r.json', '{"tipo":"hexencolor-respaldo","paletas":[]}')).toThrow(/Guardadas/);
    expect(() => file('r.json', '{"error":"not found"}')).toThrow(/Lospec/);
    expect(() => file('r.json', '{"colores": [')).toThrow(/no se puede leer/);
  });

  it('HEX de Lospec y lista con nombres', () => {
    expect(file('cybergum6.hex', CYBERGUM.map((h) => h.slice(1).toLowerCase()).join('\n')).colors.map((c) => c.hex)).toEqual(CYBERGUM);
    const p = file('l.txt', '#FF2D2D Rojo vivo\n#00F2FE - Cian\n');
    expect(p.colors).toEqual([{ hex: '#FF2D2D', name: 'Rojo vivo' }, { hex: '#00F2FE', name: 'Cian' }]);
    expect(p.name).toBe('l');
  });

  it('GIMP .gpl', () => {
    const p = file('a.gpl', 'GIMP Palette\nName: Mi paleta\nColumns: 4\n#\n255  45  45\tRojo\n 30 79 255 Untitled\n');
    expect(p).toMatchObject({ name: 'Mi paleta', colors: [{ hex: '#FF2D2D', name: 'Rojo' }, { hex: '#1E4FFF' }] });
    expect(p.colors[1].name).toBeUndefined();
  });

  it('JASC-PAL y Paint.NET', () => {
    expect(file('a.pal', 'JASC-PAL\r\n0100\r\n2\r\n255 45 45\r\n0 242 254\r\n').colors.map((c) => c.hex)).toEqual(['#FF2D2D', '#00F2FE']);
    expect(file('a.txt', '; paint.net\nFFFF2D2D\nff00f2fe\n').colors.map((c) => c.hex)).toEqual(['#FF2D2D', '#00F2FE']);
  });

  it('CSV con encabezado, comillas y ; o con columnas R,G,B', () => {
    const p = file('a.csv', 'nombre;hex;rgb\n"Rojo; vivo";#FF2D2D;"255,45,45"\nAzul;1E4FFF;x\n');
    expect(p.colors).toEqual([{ hex: '#FF2D2D', name: 'Rojo; vivo' }, { hex: '#1E4FFF', name: 'Azul' }]);
    expect(file('b.csv', 'r,g,b\n255,45,45\n').colors).toEqual([{ hex: '#FF2D2D', name: undefined }]);
    expect(file('c.csv', '#FF2D2D,Rojo\n').colors).toEqual([{ hex: '#FF2D2D', name: 'Rojo' }]);
  });

  it('Krita .kpl', () => {
    const xml = `<?xml version="1.0"?><ColorSet version="2.0" name="Krita &amp; yo" columns="8">
      <ColorSetEntry name="Rojo" id="#FF2D2D" bitdepth="U8" spot="false"><sRGB r="1" g="0.176470588" b="0.176470588"/><Position row="0" column="0"/></ColorSetEntry>
      <ColorSetEntry name="Cian" id="#00F2FE" bitdepth="U8" spot="false"><sRGB r="0" g="0.949019608" b="0.996078431"/><Position row="0" column="1"/></ColorSetEntry>
    </ColorSet>`;
    const zip = zipSync({ mimetype: [strToU8('application/x-krita-palette'), { level: 0 }], 'colorset.xml': strToU8(xml) });
    const p = parsePaletteFile('a.kpl', zip);
    expect(p).toMatchObject({ name: 'Krita & yo', colors: [{ hex: '#FF2D2D', name: 'Rojo' }, { hex: '#00F2FE', name: 'Cian' }] });
  });

  it('sin colores o archivo enorme', () => {
    expect(() => file('a.txt', 'hola mundo')).toThrow(/No encontré colores/);
    expect(() => parsePaletteFile('a.txt', new Uint8Array(6 * 1024 * 1024))).toThrow(/5 MB/);
  });
});

describe('enlace de Lospec', () => {
  it('extrae solo el nombre y arma la dirección del JSON', () => {
    expect(lospecSlug('https://lospec.com/palette-list/cybergum6')).toEqual({ slug: 'cybergum6', url: 'https://lospec.com/palette-list/cybergum6.json' });
    expect(lospecSlug('lospec.com/palette-list/Cybergum6/')).toMatchObject({ slug: 'cybergum6' });
    expect(lospecSlug('https://lospec.com/palette-list/cybergum6.hex')).toMatchObject({ slug: 'cybergum6' });
    expect(lospecSlug('cybergum6')).toMatchObject({ slug: 'cybergum6' });
  });
  it('explica listas, otros sitios y nombres raros', () => {
    expect(lospecSlug('https://lospec.com/palette-list')).toHaveProperty('error', expect.stringMatching(/lista/));
    expect(lospecSlug('https://lospec.com/palette-list?tag=gameboy')).toHaveProperty('error', expect.stringMatching(/lista/));
    expect(lospecSlug('https://evil.com/palette-list/x')).toHaveProperty('error', expect.stringMatching(/no es de Lospec/));
    expect(lospecSlug('https://lospec.com.evil.com/palette-list/x')).toHaveProperty('error');
    expect(lospecSlug('https://lospec.com/palette-list/a%22b')).toHaveProperty('error');
    expect(lospecSlug('')).toHaveProperty('error');
  });
});
