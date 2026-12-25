import { contrastRatio } from '../color/contrast';
import { luminance } from '../color/convert';
import { paintGradient, paintMesh } from './gradient';

export type BgColor = { hex: string; name?: string };
export type BgStyle = 'columnas' | 'filas' | 'cuadricula' | 'circulos' | 'aurora' | 'degradado' | 'ondas' | 'hexagonos' | 'rayas';
export type BgOptions = { style: BgStyle; variant: string; showHex: boolean; showName: boolean };

export const BG_STYLES: { id: BgStyle; nombre: string; labels: boolean; variants: { id: string; nombre: string }[] }[] = [
  { id: 'columnas', nombre: 'Columnas', labels: true, variants: [] },
  { id: 'filas', nombre: 'Filas', labels: true, variants: [] },
  { id: 'cuadricula', nombre: 'Cuadrícula', labels: true, variants: [] },
  { id: 'circulos', nombre: 'Círculos', labels: true, variants: [] },
  { id: 'aurora', nombre: 'Aurora', labels: false, variants: [{ id: 'nocturna', nombre: 'Nocturna' }, { id: 'clara', nombre: 'Clara' }] },
  { id: 'degradado', nombre: 'Degradado', labels: false, variants: [{ id: 'diagonal', nombre: 'Diagonal' }, { id: 'vertical', nombre: 'Vertical' }, { id: 'horizontal', nombre: 'Horizontal' }] },
  { id: 'ondas', nombre: 'Ondas', labels: false, variants: [{ id: 'suaves', nombre: 'Suaves' }, { id: 'marcadas', nombre: 'Marcadas' }] },
  { id: 'hexagonos', nombre: 'Hexágonos', labels: false, variants: [{ id: 'grandes', nombre: 'Grandes' }, { id: 'pequenos', nombre: 'Pequeños' }] },
  { id: 'rayas', nombre: 'Rayas', labels: false, variants: [{ id: 'anchas', nombre: 'Anchas' }, { id: 'finas', nombre: 'Finas' }] },
];

const ink = (hex: string) => (contrastRatio('#000000', hex) >= contrastRatio('#FFFFFF', hex) ? '#000000' : '#FFFFFF');
const byLum = (cs: BgColor[]) => [...cs].sort((a, b) => luminance(a.hex) - luminance(b.hex));
/** Pseudoazar fijo por celda: el mismo dibujo en la vista previa y en el PNG. */
const hash = (a: number, b: number) => {
  let x = (a * 374761393 + b * 668265263) | 0;
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
};

function label(ctx: CanvasRenderingContext2D, c: BgColor, x: number, y: number, unit: number, o: BgOptions, align: CanvasTextAlign, color = ink(c.hex)) {
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  let yy = y;
  if (o.showHex) {
    ctx.font = `600 ${Math.round(unit * 26)}px "JetBrains Mono Variable", ui-monospace, monospace`;
    ctx.fillText(c.hex, x, yy);
    yy -= unit * 38;
  }
  if (o.showName && c.name) {
    ctx.font = `700 ${Math.round(unit * 30)}px "Manrope Variable", system-ui, sans-serif`;
    ctx.fillText(c.name, x, yy, unit * 600);
  }
}

export function paintBackground(ctx: CanvasRenderingContext2D, w: number, h: number, colors: BgColor[], o: BgOptions) {
  const cs = colors.length ? colors : [{ hex: '#808080' }];
  const n = cs.length;
  const unit = Math.min(w, h) / 1080; // todo se escala con el lado menor
  const pad = unit * 36;
  ctx.save();
  switch (o.style) {
    case 'columnas':
    case 'filas': {
      const cols = o.style === 'columnas';
      cs.forEach((c, i) => {
        const [a, b] = cols ? [Math.round((i * w) / n), Math.round(((i + 1) * w) / n)] : [Math.round((i * h) / n), Math.round(((i + 1) * h) / n)];
        ctx.fillStyle = c.hex;
        if (cols) ctx.fillRect(a, 0, b - a, h);
        else ctx.fillRect(0, a, w, b - a);
        if (cols) label(ctx, c, (a + b) / 2, h - pad, unit, o, 'center');
        else label(ctx, c, pad, b - pad * 0.7, unit, o, 'left');
      });
      break;
    }
    case 'cuadricula': {
      const cols = Math.max(1, Math.round(Math.sqrt((n * w) / h)));
      const rows = Math.ceil(n / cols);
      cs.forEach((c, i) => {
        const row = Math.floor(i / cols);
        const inRow = row === rows - 1 ? n - row * cols : cols; // la última fila se estira
        const col = i - row * cols;
        const [x0, x1] = [Math.round((col * w) / inRow), Math.round(((col + 1) * w) / inRow)];
        const [y0, y1] = [Math.round((row * h) / rows), Math.round(((row + 1) * h) / rows)];
        ctx.fillStyle = c.hex;
        ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
        label(ctx, c, x0 + pad, y1 - pad * 0.7, unit, o, 'left');
      });
      break;
    }
    case 'circulos': {
      const bg = byLum(cs)[0].hex;
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      const cols = Math.max(1, Math.min(n, Math.round(Math.sqrt((n * w) / h))));
      const rows = Math.ceil(n / cols);
      const cell = Math.min(w / cols, h / rows);
      const r = cell * 0.34;
      cs.forEach((c, i) => {
        const row = Math.floor(i / cols);
        const inRow = row === rows - 1 ? n - row * cols : cols;
        const x = w / 2 + (i - row * cols - (inRow - 1) / 2) * cell;
        const y = h / 2 + (row - (rows - 1) / 2) * cell - (o.showHex || o.showName ? cell * 0.08 : 0);
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = c.hex;
        ctx.fill();
        ctx.lineWidth = Math.max(1, unit * 2);
        ctx.strokeStyle = ink(bg) === '#FFFFFF' ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.2)';
        ctx.stroke();
        const s = Math.min(1, cell / (unit * 420));
        label(ctx, c, x, y + r + unit * 70 * s + (o.showName && o.showHex ? unit * 38 : 0), unit * s, o, 'center', ink(bg));
      });
      break;
    }
    case 'aurora': {
      const dark = o.variant !== 'clara';
      const sortedC = byLum(cs);
      const base = dark ? '#05060A' : '#F7F7F5';
      const points = (n >= 3 ? (dark ? sortedC.slice(1) : sortedC.slice(0, -1)) : sortedC)
        .map((c, i) => ({ id: String(i), hex: c.hex, x: 15 + ((i * 61.8) % 70), y: 25 + ((i * 38.2) % 55), size: 45 + (i % 3) * 10 }));
      paintMesh(ctx, w, h, { base, points });
      break;
    }
    case 'degradado': {
      const angle = o.variant === 'vertical' ? 180 : o.variant === 'horizontal' ? 90 : 135;
      const stops = cs.map((c, i) => ({ id: String(i), hex: c.hex, pos: n === 1 ? 0 : (i / (n - 1)) * 100 }));
      paintGradient(ctx, w, h, { type: 'lineal', angle, cx: 50, cy: 50, interp: 'oklab', stops });
      break;
    }
    case 'ondas': {
      const amp = (o.variant === 'marcadas' ? 0.07 : 0.03) * h;
      ctx.fillStyle = cs[0].hex;
      ctx.fillRect(0, 0, w, h);
      for (let i = 1; i < n; i++) {
        const top = (i / n) * h;
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = 0; x <= w; x += Math.max(2, w / 240)) ctx.lineTo(x, top + amp * Math.sin((x / w) * Math.PI * 3 + i * 1.3));
        ctx.lineTo(w, top + amp * Math.sin(Math.PI * 3 + i * 1.3));
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fillStyle = cs[i].hex;
        ctx.fill();
      }
      break;
    }
    case 'hexagonos': {
      ctx.fillStyle = byLum(cs)[0].hex;
      ctx.fillRect(0, 0, w, h);
      const r = Math.min(w, h) / (o.variant === 'pequenos' ? 18 : 8);
      const hw = Math.sqrt(3) * r;
      for (let row = -1; row * 1.5 * r < h + r; row++) {
        for (let col = -1; col * hw < w + hw; col++) {
          const cx = col * hw + (row % 2 ? hw / 2 : 0);
          const cy = row * 1.5 * r;
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = (Math.PI / 3) * k + Math.PI / 6;
            ctx.lineTo(cx + r * 0.93 * Math.cos(a), cy + r * 0.93 * Math.sin(a));
          }
          ctx.closePath();
          ctx.fillStyle = cs[Math.floor(hash(row + 7, col + 7) * n)].hex;
          ctx.fill();
        }
      }
      break;
    }
    case 'rayas': {
      const sw = Math.min(w, h) / (o.variant === 'finas' ? 28 : 9);
      const diag = Math.hypot(w, h);
      ctx.translate(w / 2, h / 2);
      ctx.rotate(-Math.PI / 4);
      for (let i = 0, x = -diag / 2; x < diag / 2; i++, x += sw) {
        ctx.fillStyle = cs[i % n].hex;
        ctx.fillRect(x, -diag / 2, sw * 1.02, diag); // leve solape: sin hilos entre rayas
      }
      break;
    }
  }
  ctx.restore();
}
