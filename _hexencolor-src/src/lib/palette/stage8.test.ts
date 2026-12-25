import { describe, expect, it } from 'vitest';
import { strFromU8, strToU8, unzipSync } from 'fflate';
import { contrastRatio, formatRatio } from '../color/contrast';
import { decodeShare, encodeShare, sheetRow, toCss, toCsv, toHexList, toJson, toKpl, toScss, toTailwind, toTxt, varName, type ExportColor } from './exports';
import { parsePaletteFile } from './formats';

const NAMES = ['Rojo vivo', 'Azul «Daikeru»', 'Café, con leche', 'Verde "menta"', 'Ñandú & cía', 'Gris 50 %'];
const TWENTY: ExportColor[] = Array.from({ length: 20 }, (_, i) => ({
  hex: '#' + ((i * 0x0b3c5d + 0x1e4fff) & 0xffffff).toString(16).toUpperCase().padStart(6, '0'),
  name: `${NAMES[i % NAMES.length]} ${i + 1}`,
}));
const back = (file: string, data: string | Uint8Array) => parsePaletteFile(file, typeof data === 'string' ? strToU8(data) : data).colors;

describe('descargas', () => {
  it('ficha: valores de #FF2D2D y contraste con blanco y negro', () => {
    const r = sheetRow({ hex: '#FF2D2D', name: 'Rojo' });
    expect(r).toMatchObject({ nombre: 'Rojo', hex: '#FF2D2D', rgb: '255, 45, 45', hsl: '0°, 100 %, 59 %', cmyk_aprox: '0 %, 82 %, 82 %, 0 %', web_seguro: '#FF3333' });
    expect(r.contraste_blanco).toBe(`${formatRatio(contrastRatio('#FF2D2D', '#FFFFFF'))}:1`);
    expect(r.contraste_negro).toBe('5.66:1');
    expect(r.binario).toBe('11111111 00101101 00101101');
  });

  it('20 colores: nombres y hex sobreviven en JSON, CSV, lista de hex y Krita', () => {
    for (const [file, data] of [
      ['p.json', toJson('Veinte', TWENTY)],
      ['p.csv', toCsv(TWENTY)],
      ['p.txt', toHexList(TWENTY)],
      ['p.kpl', toKpl('Veinte', TWENTY)],
    ] as const) {
      expect(back(file, data), file).toEqual(TWENTY.map((c) => ({ hex: c.hex, name: c.name })));
    }
  });

  it('20 colores: nombres y hex presentes en TXT, CSS, SCSS y Tailwind', () => {
    for (const out of [toTxt('Veinte', TWENTY), toCss('Veinte', TWENTY), toScss('Veinte', TWENTY), toTailwind('Veinte', TWENTY)]) {
      for (const c of TWENTY) {
        expect(out).toContain(c.hex);
        expect(out).toContain(c.name);
      }
    }
    expect(toTailwind('X', TWENTY)).toContain('@theme {');
    expect(toCss('X', [{ hex: '#FF2D2D', name: 'Rojo */ vivo' }])).not.toMatch(/Rojo \*\/ vivo/); // no cierra el comentario
  });

  it('nombres de variable únicos y válidos', () => {
    const used = new Set<string>();
    expect([varName('Rojo vivo', 0, used), varName('Rojo  vivo!', 1, used), varName('50 %', 2, used), varName('', 3, used)]).toEqual(['rojo-vivo', 'rojo-vivo-2', 'c-50', 'color-4']);
  });

  it('Krita: mimetype primero y sin comprimir, colorset 2.0 y profiles.xml', () => {
    const zip = toKpl('Daikeru & CS', TWENTY.slice(0, 2));
    // Cabecera local del primer archivo: nombre "mimetype" y método 0 (guardado).
    expect(strFromU8(zip.slice(30, 38))).toBe('mimetype');
    expect(zip[8] | (zip[9] << 8)).toBe(0);
    expect(strFromU8(zip.slice(38, 38 + 27))).toBe('application/x-krita-palette');
    const files = unzipSync(zip);
    expect(Object.keys(files)).toEqual(['mimetype', 'colorset.xml', 'profiles.xml']);
    const xml = strFromU8(files['colorset.xml']);
    expect(xml).toContain('<ColorSet version="2.0" name="Daikeru &amp; CS"');
    expect(xml).toMatch(/<ColorSetEntry name="Rojo vivo 1" id="#[0-9A-F]{6}" spot="false" bitdepth="U8">/);
    expect(xml).toContain('<Position row="0" column="1"/>');
    expect(strFromU8(files['profiles.xml'])).toContain('colorDepthId="U8"');
  });
});

describe('enlace para compartir', () => {
  it('ida y vuelta con nombres y autor', () => {
    const code = encodeShare('Daikeru CS', TWENTY, 'Yo');
    expect(code).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(decodeShare(code)).toEqual({ name: 'Daikeru CS', author: 'Yo', colors: TWENTY.map((c) => ({ hex: c.hex, name: c.name })) });
  });
  it('rechaza o limita lo que no corresponde', () => {
    expect(decodeShare('')).toBeNull();
    expect(decodeShare('%%%')).toBeNull();
    expect(decodeShare('a'.repeat(30000))).toBeNull();
    const enc = (o: unknown) => btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    expect(decodeShare(enc({ v: 2, c: [['FF0000']] }))).toBeNull();
    expect(decodeShare(enc({ v: 1, c: [['zzzzzz'], [123]] }))).toBeNull();
    const big = decodeShare(enc({ v: 1, n: 'x'.repeat(500), c: Array.from({ length: 400 }, (_, i) => ['FF0000', i ? 'y' : '<b>y</b>'.repeat(30)]) }))!;
    expect(big.colors).toHaveLength(300);
    expect(big.name).toHaveLength(80);
    expect(big.colors[0].name!.length).toBeLessThanOrEqual(80);
  });
});
