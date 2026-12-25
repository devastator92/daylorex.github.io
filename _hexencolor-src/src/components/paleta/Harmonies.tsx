import { useId, useState } from 'react';
import { hexToRgb, hslToRgb, rgbToHex, rgbToHsl } from '../../lib/color/convert';
import { HARMONIES, harmony, rgbToRybHue, rybToRgbHue, type HarmonyKind, type Wheel } from '../../lib/color/harmony';
import { addColors } from '../../lib/palette/model';
import { store } from '../../state/store';
import { toast } from '../Toast';
import { Section, SwatchRow, useFocusColor } from './common';

/** Posición en la rueda (grados, 0 arriba) de un color según el tipo de rueda. */
const wheelAngle = (hex: string, wheel: Wheel) => {
  const h = rgbToHsl(hexToRgb(hex)).h;
  return wheel === 'rgb' ? h : rgbToRybHue(h);
};

function WheelSvg({ hexes, wheel }: { hexes: string[]; wheel: Wheel }) {
  const seg = 36;
  const pt = (deg: number, r: number) => {
    const a = (deg * Math.PI) / 180;
    return [50 + Math.sin(a) * r, 50 - Math.cos(a) * r];
  };
  const marks = hexes.map((h) => ({ hex: h, deg: wheelAngle(h, wheel) }));
  return (
    <svg viewBox="0 0 100 100" className="w-full max-w-64" role="img" aria-label={`Rueda ${wheel === 'rgb' ? 'digital' : 'de pintor'} con ${hexes.join(', ')}`}>
      {Array.from({ length: seg }, (_, i) => {
        const a0 = (i * 360) / seg, a1 = ((i + 1) * 360) / seg;
        const hue = wheel === 'rgb' ? a0 + 5 : rybToRgbHue(a0 + 5);
        const [x0, y0] = pt(a0, 48), [x1, y1] = pt(a1, 48), [x2, y2] = pt(a1, 30), [x3, y3] = pt(a0, 30);
        return <path key={i} d={`M${x0},${y0} A48,48 0 0 1 ${x1},${y1} L${x2},${y2} A30,30 0 0 0 ${x3},${y3} Z`} fill={rgbToHex(hslToRgb({ h: hue, s: 1, l: 0.5 }))} />;
      })}
      {marks.length > 1 && <polygon points={marks.map((m) => pt(m.deg, 39).join(',')).join(' ')} fill="none" stroke="var(--text)" strokeWidth="0.8" />}
      {marks.map((m, i) => {
        const [x, y] = pt(m.deg, 39);
        return <circle key={i} cx={x} cy={y} r={i === 0 ? 5 : 3.8} fill={m.hex} stroke="var(--text)" strokeWidth="1" />;
      })}
    </svg>
  );
}

/** 3. Armonías en la rueda, digital (RGB) y de pintor (RYB). */
export function Harmonies() {
  const { hex } = useFocusColor();
  const [wheel, setWheel] = useState<Wheel>('rgb');
  const [kind, setKind] = useState<HarmonyKind>('complementaria');
  const id = useId();
  if (!hex) return null;
  const selected = harmony(hex, kind, wheel);

  return (
    <Section id="armonias" title="Armonías en la rueda" intro="Elige una armonía para verla en la rueda. Toca una muestra para copiar su hex.">
      <fieldset className="flex flex-wrap gap-3">
        <legend className="mb-1 text-sm font-semibold">Rueda</legend>
        {(['rgb', 'ryb'] as const).map((w) => (
          <label key={w} className="flex min-h-10 items-center gap-2 text-sm">
            <input type="radio" name={`${id}-r`} checked={wheel === w} onChange={() => setWheel(w)} />
            {w === 'rgb' ? 'Digital (RGB): pantallas' : 'De pintor (RYB): pigmentos'}
          </label>
        ))}
      </fieldset>
      <div className="grid items-start gap-6 md:grid-cols-[16rem_1fr]">
        <WheelSvg hexes={selected} wheel={wheel} />
        <ul className="flex flex-col gap-3">
          {HARMONIES.map((h) => {
            const colors = harmony(hex, h.id, wheel);
            return (
              <li key={h.id} className={`flex flex-col gap-2 rounded-xl border p-3 ${kind === h.id ? 'border-text' : 'border-line'}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="flex items-center gap-2 font-semibold">
                    <input type="radio" name={`${id}-h`} checked={kind === h.id} onChange={() => setKind(h.id)} />
                    {h.nombre}
                  </label>
                  <button
                    type="button"
                    className="btn min-h-9 text-xs"
                    onClick={() => {
                      store.edit((s) => ({ ...s, colors: addColors(s.colors, colors.filter((c) => c !== hex.toUpperCase())) }));
                      toast('Colores agregados a la paleta');
                    }}
                  >
                    Agregar a la paleta
                  </button>
                </div>
                <p className="text-sm text-muted">{h.uso}</p>
                <SwatchRow hexes={colors} label={`${h.nombre}: ${colors.join(', ')}`} size="sm" />
              </li>
            );
          })}
        </ul>
      </div>
    </Section>
  );
}
