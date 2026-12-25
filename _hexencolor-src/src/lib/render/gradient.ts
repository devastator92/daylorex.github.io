import { hexToRgb, oklabToRgb, rgbToHex, rgbToOklab } from '../color/convert';

// Un mismo modelo produce el CSS, la vista previa y el PNG; vista previa y PNG usan la misma función de dibujo.

export type Stop = { id: string; hex: string; pos: number }; // pos 0–100
export type GradientType = 'lineal' | 'radial' | 'conico';
export type Interp = 'oklab' | 'rgb';
export type Gradient = { id: 'actual'; type: GradientType; angle: number; cx: number; cy: number; interp: Interp; stops: Stop[] };

export type MeshPoint = { id: string; x: number; y: number; hex: string; size: number }; // x, y, size en % del lienzo
export type Mesh = { id: 'actual'; base: string; points: MeshPoint[] };

export type Paint = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;

const sorted = (stops: { hex: string; pos: number }[]) => [...stops].sort((a, b) => a.pos - b.pos);

function mixOklab(a: string, b: string, t: number) {
  const A = rgbToOklab(hexToRgb(a));
  const B = rgbToOklab(hexToRgb(b));
  return rgbToHex(oklabToRgb({ l: A.l + (B.l - A.l) * t, a: A.a + (B.a - A.a) * t, b: A.b + (B.b - A.b) * t }));
}

/** El lienzo interpola en RGB; para OKLab se agregan paradas intermedias calculadas en OKLab. */
export function expandStops(stops: { hex: string; pos: number }[], interp: Interp, perSegment = 16) {
  const s = sorted(stops);
  if (interp === 'rgb' || s.length < 2) return s.map(({ hex, pos }) => ({ hex, pos }));
  const out: { hex: string; pos: number }[] = [];
  for (let i = 0; i < s.length - 1; i++) {
    const [a, b] = [s[i], s[i + 1]];
    for (let k = 0; k < perSegment; k++) out.push({ hex: k ? mixOklab(a.hex, b.hex, k / perSegment) : a.hex, pos: a.pos + ((b.pos - a.pos) * k) / perSegment });
  }
  out.push({ hex: s[s.length - 1].hex, pos: s[s.length - 1].pos });
  return out;
}

const r1 = (v: number) => Math.round(v * 10) / 10;

export function gradientCss(g: Gradient): string {
  const stops = sorted(g.stops)
    .map((s) => `${s.hex} ${r1(s.pos)}%`)
    .join(', ');
  const inter = g.interp === 'oklab' ? ' in oklab' : '';
  if (g.type === 'lineal') return `linear-gradient(${r1(g.angle)}deg${inter}, ${stops})`;
  if (g.type === 'radial') return `radial-gradient(circle farthest-corner at ${r1(g.cx)}% ${r1(g.cy)}%${inter}, ${stops})`;
  return `conic-gradient(from ${r1(g.angle)}deg at ${r1(g.cx)}% ${r1(g.cy)}%${inter}, ${stops})`;
}

/** Extremos de la línea de un degradado lineal CSS (0° hacia arriba, sentido horario). */
export function linearEnds(angleDeg: number, w: number, h: number) {
  const t = (angleDeg * Math.PI) / 180;
  const [dx, dy] = [Math.sin(t), -Math.cos(t)];
  const half = (Math.abs(w * dx) + Math.abs(h * dy)) / 2;
  return { x0: w / 2 - dx * half, y0: h / 2 - dy * half, x1: w / 2 + dx * half, y1: h / 2 + dy * half };
}

export function paintGradient(ctx: CanvasRenderingContext2D, w: number, h: number, g: Pick<Gradient, 'type' | 'angle' | 'cx' | 'cy' | 'interp' | 'stops'>) {
  const [cx, cy] = [(g.cx / 100) * w, (g.cy / 100) * h];
  let grad: CanvasGradient;
  if (g.type === 'lineal') {
    const e = linearEnds(g.angle, w, h);
    grad = ctx.createLinearGradient(e.x0, e.y0, e.x1, e.y1);
  } else if (g.type === 'radial') {
    const r = Math.max(Math.hypot(cx, cy), Math.hypot(w - cx, cy), Math.hypot(cx, h - cy), Math.hypot(w - cx, h - cy));
    grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
  } else grad = ctx.createConicGradient(((g.angle - 90) * Math.PI) / 180, cx, cy);
  for (const s of expandStops(g.stops, g.interp)) grad.addColorStop(Math.min(1, Math.max(0, s.pos / 100)), s.hex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
}

const rgbStr = (hex: string, a?: number) => {
  const { r, g, b } = hexToRgb(hex);
  return a === undefined ? `rgb(${r} ${g} ${b})` : `rgb(${r} ${g} ${b} / ${a})`;
};

/** Malla: manchas elípticas (radio = tamaño en % del ancho y del alto) sobre un color base. La primera queda arriba. */
export function meshCss(m: Mesh): string {
  const layers = m.points.map((p) => `radial-gradient(${r1(p.size)}% ${r1(p.size)}% at ${r1(p.x)}% ${r1(p.y)}%, ${rgbStr(p.hex)} 0%, ${rgbStr(p.hex, 0)} 100%)`);
  return `background-color: ${m.base};\nbackground-image:\n  ${layers.join(',\n  ') || 'none'};`;
}

export function paintMesh(ctx: CanvasRenderingContext2D, w: number, h: number, m: Pick<Mesh, 'base' | 'points'>) {
  ctx.fillStyle = m.base;
  ctx.fillRect(0, 0, w, h);
  for (const p of [...m.points].reverse()) {
    const [x, y, rx, ry] = [(p.x / 100) * w, (p.y / 100) * h, Math.max(0.5, (p.size / 100) * w), Math.max(0.5, (p.size / 100) * h)];
    const { r, g, b } = hexToRgb(p.hex);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(rx, ry);
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    grad.addColorStop(0, `rgba(${r},${g},${b},1)`);
    grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(-x / rx, -y / ry, w / rx, h / ry);
    ctx.restore();
  }
}

// ---------- Exportación ----------

export const PNG_SIZES = [
  { id: 'fhd', w: 1920, h: 1080, label: '1920 × 1080 (Full HD)' },
  { id: 'qhd', w: 2560, h: 1440, label: '2560 × 1440 (QHD)' },
  { id: '4k', w: 3840, h: 2160, label: '3840 × 2160 (4K)' },
  { id: 'ultra', w: 3440, h: 1440, label: '3440 × 1440 (ultrapanorámica)' },
  { id: 'cel', w: 1179, h: 2556, label: '1179 × 2556 (celular vertical)' },
] as const;
export type PngSize = (typeof PNG_SIZES)[number];
