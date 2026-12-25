import { WcagHelp } from '../WcagHelp';
import { ASSOCIATIONS } from '../../lib/color/analysis';
import { formatRatio, wcag } from '../../lib/color/contrast';
import { familyEs } from '../../lib/color/names';
import { rotateHue } from '../../lib/color/harmony';
import { Section, useFocusColor } from './common';

function Badge({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span className={`rounded px-1.5 py-0.5 text-xs font-bold ${ok ? 'bg-text text-bg' : 'border border-line-strong text-muted line-through'}`}>
      {label}
      <span className="sr-only">{ok ? ' cumple' : ' no cumple'}</span>
    </span>
  );
}

/** 5. Cómo se lee y se percibe: contraste con cada color, contraste simultáneo y asociaciones. */
export function Perception() {
  const { hex, palette } = useFocusColor();
  if (!hex || !palette) return null;
  const others = [...new Set(['#FFFFFF', '#000000', ...palette.colors.map((c) => c.hex)])].filter((h) => h !== hex);
  const family = familyEs(hex);
  const surrounds = [
    { bg: '#000000', label: 'Sobre negro' },
    { bg: '#FFFFFF', label: 'Sobre blanco' },
    { bg: '#808080', label: 'Sobre gris' },
    { bg: rotateHue(hex, 180), label: 'Sobre su complemento' },
  ];

  return (
    <Section id="percepcion" title="Cómo se lee y se percibe">
      <div className="flex flex-col gap-2">
        <h3 className="font-semibold">Contraste con cada color</h3>
        <p className="text-sm text-muted">Texto en {hex} sobre cada fondo, con su relación WCAG 2<WcagHelp />. AA pide 4.5:1 en texto normal y 3:1 en texto grande; AAA, 7:1 y 4.5:1.</p>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {others.map((bg) => {
            const r = wcag(hex, bg);
            return (
              <li key={bg} className="flex items-center gap-3 rounded-xl border border-line p-2">
                <span data-muestra className="flex size-12 shrink-0 items-center justify-center rounded-lg border border-line text-lg font-bold" style={{ background: bg, color: hex }}>
                  Aa
                </span>
                <div className="flex flex-col gap-1">
                  <span className="text-sm">
                    <span className="mono">{bg}</span> · <strong>{formatRatio(r.ratio)}:1</strong>
                  </span>
                  <span className="flex gap-1">
                    <Badge ok={r.aaNormal} label="AA" />
                    <Badge ok={r.aaLarge} label="AA grande" />
                    <Badge ok={r.aaaNormal} label="AAA" />
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="flex flex-col gap-2">
        <h3 className="font-semibold">Contraste simultáneo</h3>
        <p className="text-sm text-muted">El cuadro central es siempre {hex}, pero el entorno cambia cómo lo percibimos: más claro sobre negro, más oscuro sobre blanco y más intenso junto a su complemento.</p>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {surrounds.map((s) => (
            <li key={s.label} className="flex flex-col gap-1">
              <div data-muestra className="flex aspect-square items-center justify-center rounded-xl border border-line" style={{ background: s.bg }}>
                <span className="size-1/3 rounded" style={{ background: hex }} />
              </div>
              <span className="text-sm">{s.label}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-col gap-2">
        <h3 className="font-semibold">Asociaciones habituales</h3>
        <p>
          <strong>{family}:</strong> {ASSOCIATIONS[family] ?? 'sin asociaciones registradas.'}
        </p>
        <p className="text-sm text-muted">Estas asociaciones dependen de la cultura, la época y el contexto: tómalas como punto de partida, no como reglas.</p>
      </div>
    </Section>
  );
}
