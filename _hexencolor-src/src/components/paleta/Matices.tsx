import { related, shades, tints, tones } from '../../lib/color/harmony';
import { Section, SwatchRow, useFocusColor } from './common';

/** 4. Matices: sombras, tintes, tonos y colores relacionados. */
export function Matices() {
  const { hex } = useFocusColor();
  if (!hex) return null;
  const rows = [
    { t: 'Sombras', d: 'Mezclado con negro.', c: shades(hex) },
    { t: 'Tintes', d: 'Mezclado con blanco.', c: tints(hex) },
    { t: 'Tonos', d: 'Mezclado con gris.', c: tones(hex) },
    { t: 'Colores relacionados', d: 'Vecinos en la rueda y variaciones de saturación.', c: related(hex) },
  ];
  return (
    <Section id="matices" title="Matices" intro="Toca una muestra para copiar su hex.">
      {rows.map((r) => (
        <div key={r.t} className="flex flex-col gap-2">
          <h3 className="font-semibold">
            {r.t} <span className="text-sm font-normal text-muted">· {r.d}</span>
          </h3>
          <SwatchRow hexes={r.c} label={`${r.t} de ${hex}`} size="sm" />
        </div>
      ))}
    </Section>
  );
}
