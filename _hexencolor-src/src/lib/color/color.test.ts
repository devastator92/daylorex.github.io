import { describe, expect, it } from 'vitest';
import {
  channelBases,
  cmykToRgb,
  colorData,
  colorTemperature,
  hexToRgb,
  hslToRgb,
  hsvToRgb,
  labToRgb,
  normalizeHex,
  oklabToRgb,
  rgbToCmyk,
  rgbToHex,
  rgbToHsl,
  rgbToHsv,
  rgbToLab,
  rgbToLch,
  rgbToOklab,
  round,
} from './convert';
import { deltaE2000 } from './deltaE';
import { adjustTextLightness, contrastRatio, formatRatio, wcag } from './contrast';
import { harmony, monochromatic, rgbToRybHue, rybToRgbHue, shades, tints } from './harmony';
import { mixColors, mixSteps } from './mix';
import { ramp } from './ramp';
import { simulate } from './vision';
import { sortIndices } from './sort';
import { familyEs, indexNames, nearestName } from './names';

const DAIKERU = ['#1E4FFF', '#0C1F66', '#111111', '#FF2D2D', '#00F2FE'];

describe('hex', () => {
  it('normaliza con y sin #, corto y largo', () => {
    expect(normalizeHex('ff2d2d')).toBe('#FF2D2D');
    expect(normalizeHex('#abc')).toBe('#AABBCC');
    expect(normalizeHex(' #1e4fff ')).toBe('#1E4FFF');
    expect(normalizeHex('##FF2D2D')).toBeNull();
    expect(normalizeHex('#GG0000')).toBeNull();
    expect(normalizeHex('#FF2D2')).toBeNull();
  });
});

describe('caso #FF2D2D', () => {
  const d = colorData('#FF2D2D');
  it('RGB 255, 45, 45', () => expect(d.rgb).toEqual({ r: 255, g: 45, b: 45 }));
  it('HSL 0°, 1.00, 0.59', () => {
    expect(round(d.hsl.h)).toBe(0);
    expect(round(d.hsl.s, 2)).toBe(1);
    expect(round(d.hsl.l, 2)).toBe(0.59);
  });
  it('CMYK 0, 0.82, 0.82, 0', () => {
    expect([d.cmyk.c, d.cmyk.m, d.cmyk.y, d.cmyk.k].map((v) => round(v, 2))).toEqual([0, 0.82, 0.82, 0]);
  });
  it('web seguro #FF3333', () => expect(d.webSafe).toBe('#FF3333'));
  it('complementario HSL #2DFFFF', () => expect(harmony('#FF2D2D', 'complementaria')[1]).toBe('#2DFFFF'));
});

describe('caso #FF7617', () => {
  const d = colorData('#FF7617');
  it('HSL 25, 100 %, 55 %', () => {
    expect([round(d.hsl.h), round(d.hsl.s * 100), round(d.hsl.l * 100)]).toEqual([25, 100, 55]);
  });
  it('CMYK 0, 54, 91, 0 %', () => {
    expect([d.cmyk.c, d.cmyk.m, d.cmyk.y, d.cmyk.k].map((v) => round(v * 100))).toEqual([0, 54, 91, 0]);
  });
  it('web seguro #FF6600', () => expect(d.webSafe).toBe('#FF6600'));
});

describe('ida y vuelta sin pérdida en 8 bits', () => {
  const samples = [...DAIKERU, '#000000', '#FFFFFF', '#808080', '#FF7617', '#3D933E', '#7F00FF', '#00FF80'];
  it.each(samples)('%s', (hex) => {
    const rgb = hexToRgb(hex);
    expect(rgbToHex(hslToRgb(rgbToHsl(rgb)))).toBe(hex);
    expect(rgbToHex(hsvToRgb(rgbToHsv(rgb)))).toBe(hex);
    expect(rgbToHex(cmykToRgb(rgbToCmyk(rgb)))).toBe(hex);
    expect(rgbToHex(labToRgb(rgbToLab(rgb)))).toBe(hex);
    expect(rgbToHex(oklabToRgb(rgbToOklab(rgb)))).toBe(hex);
  });
});

describe('espacios CIE', () => {
  it('blanco D65 en XYZ, Lab y Yxy', () => {
    const d = colorData('#FFFFFF');
    expect(d.xyz.x).toBeCloseTo(95.047, 1);
    expect(d.xyz.y).toBeCloseTo(100, 1);
    expect(d.lab.l).toBeCloseTo(100, 2);
    expect(Math.abs(d.lab.a)).toBeLessThan(0.01);
    expect(d.yxy.x).toBeCloseTo(0.3127, 3);
    expect(d.hunterLab.l).toBeCloseTo(100, 2);
  });
  it('rojo puro en Lab ≈ 53.24, 80.09, 67.20', () => {
    const lab = colorData('#FF0000').lab;
    expect(lab.l).toBeCloseTo(53.24, 1);
    expect(lab.a).toBeCloseTo(80.09, 1);
    expect(lab.b).toBeCloseTo(67.2, 1);
  });
  it('negro no produce NaN', () => {
    const d = colorData('#000000');
    for (const v of Object.values(d.hunterLab)) expect(Number.isFinite(v)).toBe(true);
    expect(d.yxy.Y).toBe(0);
  });
});

describe('temperatura', () => {
  it('negro puro: sin dato', () => expect(colorTemperature('#000000')).toBeNull());
  it('blanco ≈ 6.500 K', () => {
    const t = colorTemperature('#FFFFFF')!;
    expect(t).toBeGreaterThan(6400);
    expect(t).toBeLessThan(6600);
  });
  it('siempre entre 1.000 y 40.000 K', () => {
    for (const h of [...DAIKERU, '#0000FF', '#00FF00', '#FF0000', '#010101', '#FFFF00']) {
      const t = colorTemperature(h)!;
      expect(t).toBeGreaterThanOrEqual(1000);
      expect(t).toBeLessThanOrEqual(40000);
    }
  });
  it('un naranja es más cálido que un celeste', () => {
    expect(colorTemperature('#FF9933')!).toBeLessThan(colorTemperature('#99CCFF')!);
  });
});

describe('base numérica', () => {
  it('canales de #FF2D2D', () => {
    expect(channelBases('#FF2D2D')[1]).toEqual({ channel: 'G', bin: '00101101', oct: '55', dec: '45', hex: '2D' });
  });
});

describe('CIEDE2000 (datos de Sharma et al.)', () => {
  const pairs: [number[], number[], number][] = [
    [[50, 2.6772, -79.7751], [50, 0, -82.7485], 2.0425],
    [[50, 0, 0], [50, -1, 2], 2.3669],
    [[50, 2.5, 0], [73, 25, -18], 27.1492],
    [[60.2574, -34.0099, 36.2677], [60.4626, -34.1751, 39.4387], 1.2644],
    [[2.0776, 0.0795, -1.135], [0.9033, -0.0636, -0.5514], 0.9082],
  ];
  it.each(pairs)('%j vs %j = %d', (a, b, e) => {
    const L = (v: number[]) => ({ l: v[0], a: v[1], b: v[2] });
    expect(deltaE2000(L(a), L(b))).toBeCloseTo(e, 4);
    expect(deltaE2000(L(b), L(a))).toBeCloseTo(e, 4);
  });
});

describe('contraste WCAG 2', () => {
  it('negro sobre blanco = 21', () => expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5));
  it('mismo color = 1', () => expect(contrastRatio('#FF2D2D', '#FF2D2D')).toBe(1));
  it('niveles y recorte a 2 decimales', () => {
    const r = wcag('#767676', '#FFFFFF');
    expect(r.aaNormal).toBe(true);
    expect(r.aaaNormal).toBe(false);
    expect(formatRatio(4.4999)).toBe('4.49');
  });
  it('ajusta solo la luminosidad, con el menor cambio', () => {
    const out = adjustTextLightness('#999999', '#FFFFFF', 4.5)!;
    expect(contrastRatio(out, '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(out, '#FFFFFF')).toBeLessThan(4.7);
    const a = rgbToHsl(hexToRgb('#1E4FFF')), b = rgbToHsl(hexToRgb(adjustTextLightness('#1E4FFF', '#0C1F66', 7)!));
    expect(Math.abs(a.h - b.h)).toBeLessThan(2);
    expect(contrastRatio(rgbToHex(hslToRgb(b)), '#0C1F66')).toBeGreaterThanOrEqual(7);
  });
  it('avisa si es imposible', () => expect(adjustTextLightness('#777777', '#777777', 7)).toBeNull());
  it('si ya cumple, no cambia', () => expect(adjustTextLightness('#000000', '#FFFFFF', 7)).toBe('#000000'));
});

describe('armonías', () => {
  it('ruedas RGB y RYB son inversas', () => {
    for (const h of [0, 15, 45, 90, 150, 200, 260, 300, 350]) expect(rybToRgbHue(rgbToRybHue(h))).toBeCloseTo(h, 6);
  });
  it('en la rueda de pintor el complemento del rojo es verde', () => {
    expect(harmony('#FF2D2D', 'complementaria', 'ryb')[1]).toBe('#2DFF2D');
  });
  it('cantidad de colores por armonía', () => {
    expect(harmony('#1E4FFF', 'triadica')).toHaveLength(3);
    expect(harmony('#1E4FFF', 'cuadrada')).toHaveLength(4);
    expect(monochromatic('#1E4FFF')).toContain('#1E4FFF');
  });
  it('sombras oscurecen y tintes aclaran', () => {
    const s = shades('#FF2D2D'), t = tints('#FF2D2D');
    expect(rgbToHsl(hexToRgb(s.at(-1)!)).l).toBeLessThan(0.2);
    expect(rgbToHsl(hexToRgb(t.at(-1)!)).l).toBeGreaterThan(0.9);
  });
});

describe('mezclador', () => {
  it('RGB de #FF2D2D y #FFBF00 en partes iguales = #FF7617', () => {
    expect(mixColors([{ hex: '#FF2D2D', amount: 50 }, { hex: '#FFBF00', amount: 50 }], 'rgb')).toBe('#FF7617');
  });
  it('Pintura de #002185 y #FCD200 en partes iguales = #3D933E', () => {
    expect(mixColors([{ hex: '#002185', amount: 50 }, { hex: '#FCD200', amount: 50 }], 'pintura')).toBe('#3D933E');
  });
  it('Luz promedia en RGB lineal', () => {
    expect(mixColors([{ hex: '#000000', amount: 1 }, { hex: '#FFFFFF', amount: 1 }], 'luz')).toBe('#BCBCBC');
    expect(mixColors([{ hex: '#000000', amount: 1 }, { hex: '#FFFFFF', amount: 1 }], 'rgb')).toBe('#808080');
  });
  it('en HSL y LCH los grises no aportan tono', () => {
    const hsl = mixColors([{ hex: '#FF0000', amount: 50 }, { hex: '#808080', amount: 50 }], 'hsl')!;
    expect(rgbToHsl(hexToRgb(hsl)).h).toBeCloseTo(0, 0);
    const lch = mixColors([{ hex: '#FF0000', amount: 50 }, { hex: '#808080', amount: 50 }], 'lch')!;
    expect(rgbToLch(hexToRgb(lch)).h).toBeCloseTo(rgbToLch(hexToRgb('#FF0000')).h, 0);
  });
  it('el tono se promedia en círculo (350° + 10° = 0°)', () => {
    const out = mixColors([{ hex: rgbToHex(hslToRgb({ h: 350, s: 1, l: 0.5 })), amount: 1 }, { hex: rgbToHex(hslToRgb({ h: 10, s: 1, l: 0.5 })), amount: 1 }], 'hsl')!;
    expect(out).toBe('#FF0000');
  });
  it('cantidad 0 no aporta; todo en 0 da null', () => {
    expect(mixColors([{ hex: '#FF0000', amount: 100 }, { hex: '#0000FF', amount: 0 }], 'oklab')).toBe('#FF0000');
    expect(mixColors([{ hex: '#FF0000', amount: 0 }], 'rgb')).toBeNull();
  });
  it('tres colores y todos los modos devuelven hex', () => {
    for (const mode of ['rgb', 'hsl', 'lab', 'lch', 'pintura', 'luz', 'oklab'] as const) {
      expect(mixColors(DAIKERU.slice(0, 3).map((hex) => ({ hex, amount: 33 })), mode)).toMatch(/^#[0-9A-F]{6}$/);
    }
  });
  it('pasos intermedios', () => expect(mixSteps('#000000', '#FFFFFF', 'rgb', 3)).toEqual(['#404040', '#808080', '#BFBFBF']));
});

describe('rampas', () => {
  it.each([...DAIKERU, '#FFFFFF', '#000000', '#FFFF00', '#808080'])('%s: 10 escalones, claro a oscuro, original intacto', (hex) => {
    const r = ramp(hex);
    expect(r.map((s) => s.step)).toEqual([50, 100, 200, 300, 400, 500, 600, 700, 800, 900]);
    expect(r.filter((s) => s.original)).toHaveLength(1);
    expect(r.find((s) => s.original)!.hex).toBe(hex);
    const L = r.map((s) => rgbToOklab(hexToRgb(s.hex)).l);
    for (let i = 1; i < L.length; i++) expect(L[i]).toBeLessThanOrEqual(L[i - 1] + 1e-3);
  });
});

describe('daltonismo', () => {
  it('blanco y negro no cambian; rojo y verde se confunden en protanopia', () => {
    expect(simulate('#FFFFFF', 'protanopia')).toBe('#FFFFFF');
    expect(simulate('#000000', 'tritanopia')).toBe('#000000');
    const r = rgbToLab(hexToRgb(simulate('#FF0000', 'protanopia')));
    const g = rgbToLab(hexToRgb(simulate('#00FF00', 'protanopia')));
    expect(deltaE2000(r, g)).toBeLessThan(deltaE2000(rgbToLab(hexToRgb('#FF0000')), rgbToLab(hexToRgb('#00FF00'))));
  });
});

describe('ordenar', () => {
  it('por tono: neutros primero, luego de rojo a morado', () => {
    expect(sortIndices(DAIKERU, 'tono').map((i) => DAIKERU[i])).toEqual(['#111111', '#FF2D2D', '#00F2FE', '#1E4FFF', '#0C1F66']);
  });
  it('por brillo percibido, de oscuro a claro', () => {
    expect(sortIndices(DAIKERU, 'brillo').map((i) => DAIKERU[i])).toEqual(['#111111', '#0C1F66', '#1E4FFF', '#FF2D2D', '#00F2FE']);
  });
});

describe('nombres', () => {
  const idx = indexNames([
    { name: 'Red', hex: '#FF0000' },
    { name: 'Blue', hex: '#0000FF' },
    { name: 'Black', hex: '#000000' },
  ]);
  it('exacto', () => expect(nearestName('#ff0000', idx)).toMatchObject({ name: 'Red', exact: true }));
  it('aproximado', () => expect(nearestName('#F01010', idx)).toMatchObject({ name: 'Red', exact: false }));
  it('la búsqueda acotada da lo mismo que la fuerza bruta', async () => {
    const { colornames } = await import('color-name-list');
    const index = indexNames(colornames);
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let k = 0; k < 150; k++) {
      const hex = rgbToHex({ r: rnd() * 255, g: rnd() * 255, b: rnd() * 255 });
      const lab = rgbToLab(hexToRgb(hex));
      let best = Infinity;
      for (const c of index.byL) best = Math.min(best, deltaE2000(lab, c.lab));
      expect(nearestName(hex, index)!.distance).toBeCloseTo(best, 9);
    }
    expect(nearestName('#FF0000', index)).toMatchObject({ exact: true });
  });
  it('familia en español', () => {
    expect(DAIKERU.map(familyEs)).toEqual(['Azul', 'Azul', 'Negro', 'Rojo', 'Cian']);
    expect(familyEs('#FFFFFF')).toBe('Blanco');
    expect(familyEs('#8B4513')).toBe('Marrón');
  });
});

import { assignRoles, initials, opposingPairs, readablePairs, rule603010, warmth } from './analysis';

describe('análisis de paleta', () => {
  it('cálido, frío y neutro', () => {
    expect(['#FF2D2D', '#1E4FFF', '#111111', '#00F2FE'].map(warmth)).toEqual(['cálido', 'frío', 'neutro', 'frío']);
  });
  it('tonos opuestos y parejas legibles', () => {
    expect(opposingPairs(DAIKERU)).toContainEqual(['#FF2D2D', '#00F2FE']);
    const pairs = readablePairs(DAIKERU);
    expect(pairs[0].ratio).toBeGreaterThanOrEqual(pairs.at(-1)!.ratio);
    expect(pairs.every((p) => p.ratio >= 4.5)).toBe(true);
  });
  it('60-30-10: tres colores distintos con 5 en la paleta, y otra combinación al pedirla', () => {
    const r = rule603010(DAIKERU);
    expect(r.map((x) => x.share)).toEqual([60, 30, 10]);
    expect(new Set(r.map((x) => x.hex)).size).toBe(3);
    const combos = new Set(Array.from({ length: 6 }, (_, s) => rule603010(DAIKERU, s).map((x) => x.hex).join()));
    expect(combos.size).toBeGreaterThan(1);
    expect(rule603010(['#FF0000'])).toHaveLength(3);
  });
  it('papeles legibles en la vista de uso', () => {
    const r = assignRoles(DAIKERU);
    expect(contrastRatio(r.text, r.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(r.onAccent, r.accent)).toBeGreaterThanOrEqual(3);
  });
  it('iniciales', () => {
    expect(initials('Daikeru CS')).toBe('DC');
    expect(initials('aurora')).toBe('AU');
    expect(initials('')).toBe('HC');
  });
});
