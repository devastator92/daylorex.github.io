import { hexToRgb, linearToSrgb, rgbToHex, srgbToLinear } from './convert';

export type Deficiency = 'protanopia' | 'deuteranopia' | 'tritanopia';

// Machado, Oliveira y Fernandes (2009), severidad 1.0, en RGB lineal.
const M: Record<Deficiency, number[][]> = {
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritanopia: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
};

export function simulate(hex: string, type: Deficiency): string {
  const { r, g, b } = hexToRgb(hex);
  const v = [srgbToLinear(r), srgbToLinear(g), srgbToLinear(b)];
  const [R, G, B] = M[type].map((row) => row[0] * v[0] + row[1] * v[1] + row[2] * v[2]);
  return rgbToHex({ r: linearToSrgb(R), g: linearToSrgb(G), b: linearToSrgb(B) });
}
