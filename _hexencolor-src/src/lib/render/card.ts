import { colorData } from '../color/convert';
import { formatValues } from '../format';
import type { ExportColor } from '../palette/exports';

const W = 1400;
const HEAD = 150;
const ROW = 124;
const FOOT = 80;
const SANS = '"Manrope Variable", system-ui, sans-serif';
const MONO = '"JetBrains Mono Variable", ui-monospace, monospace';

/** La tarjeta crece en alto con la cantidad de colores. */
export const cardSize = (n: number) => ({ w: W, h: HEAD + Math.max(1, n) * ROW + FOOT });

export function paintCard(ctx: CanvasRenderingContext2D, name: string, colors: ExportColor[]) {
  const { w, h } = cardSize(colors.length);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#161616';
  ctx.font = `800 44px ${SANS}`;
  ctx.fillText(name || 'Paleta', 56, 84, w - 112);
  ctx.fillStyle = '#545454';
  ctx.font = `500 22px ${SANS}`;
  ctx.fillText(`${colors.length} ${colors.length === 1 ? 'color' : 'colores'}`, 56, 120);
  // Franja con todos los colores
  colors.forEach((c, i) => {
    ctx.fillStyle = c.hex;
    ctx.fillRect(Math.round(56 + ((w - 112) * i) / colors.length), 132, Math.ceil((w - 112) / colors.length), 6);
  });

  colors.forEach((c, i) => {
    const y = HEAD + i * ROW;
    const v = formatValues(colorData(c.hex));
    ctx.fillStyle = c.hex;
    ctx.beginPath();
    ctx.roundRect(56, y + 12, 100, 100, 14);
    ctx.fill();
    ctx.strokeStyle = '#CFCFCF';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#161616';
    ctx.font = `700 28px ${SANS}`;
    ctx.fillText(c.name, 184, y + 52, 420);
    ctx.font = `600 26px ${MONO}`;
    ctx.fillText(c.hex, 184, y + 92);
    const cols: [string, string][] = [
      ['RGB', v.rgb],
      ['CMYK', v.cmyk],
      ['HSL', v.hsl],
      ['Lab', v.lab],
    ];
    cols.forEach(([k, val], j) => {
      const x = 640 + (j % 2) * 380;
      const yy = y + 48 + Math.floor(j / 2) * 42;
      ctx.fillStyle = '#545454';
      ctx.font = `700 18px ${SANS}`;
      ctx.fillText(k, x, yy);
      ctx.fillStyle = '#161616';
      ctx.font = `500 19px ${MONO}`;
      ctx.fillText(val.replace(/\u00a0/g, ' '), x + 64, yy, 300);
    });
    if (i < colors.length - 1) {
      ctx.fillStyle = '#E9E9E9';
      ctx.fillRect(56, y + ROW - 1, w - 112, 2);
    }
  });
  ctx.fillStyle = '#545454';
  ctx.font = `500 18px ${SANS}`;
  ctx.fillText('HexenColor · CMYK aproximado, sin perfil ICC.', 56, h - 34);
}
