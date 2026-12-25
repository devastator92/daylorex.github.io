import { useState } from 'react';
import { ColorPicker } from '../components/ColorPicker';
import { HexInput } from '../components/HexInput';
import { toast } from '../components/Toast';
import { WcagHelp } from '../components/WcagHelp';
import { adjustTextLightness, formatRatio, wcag } from '../lib/color/contrast';
import { luminance } from '../lib/color/convert';
import { useActive } from '../state/store';

const level = (r: number) => (r >= 7 ? 'AAA' : r >= 4.5 ? 'AA' : r >= 3 ? 'AA grande' : 'No pasa');

function Verdict({ ok }: { ok: boolean }) {
  return <span className={`font-bold ${ok ? '' : 'text-danger'}`}>{ok ? '✓ Pasa' : '✗ No pasa'}</span>;
}

export function ContrastesPage() {
  const p = useActive();
  const hexes = [...new Set(p?.colors.map((c) => c.hex) ?? [])];
  const byLum = [...hexes].sort((a, b) => luminance(a) - luminance(b));
  const [fg, setFg] = useState(byLum[0] ?? '#111111');
  const [bg, setBg] = useState(byLum[byLum.length - 1] ?? '#FFFFFF');
  const [note, setNote] = useState('');
  const r = wcag(fg, bg);

  const adjust = (target: number, name: string) => {
    const next = adjustTextLightness(fg, bg, target);
    if (!next) return setNote(`No es posible llegar a ${name} con este fondo cambiando solo la luminosidad del texto. Prueba con otro fondo.`);
    if (next === fg.toUpperCase()) return setNote(`El texto ya cumple ${name}.`);
    setNote(`Texto ajustado a ${name}: de ${fg} a ${next}, con el menor cambio de luminosidad (${formatRatio(wcag(next, bg).ratio)}:1).`);
    setFg(next);
  };

  const rows = [
    { label: 'Texto normal, AA', need: '4.5:1', ok: r.aaNormal },
    { label: 'Texto grande, AA', need: '3:1', ok: r.aaLarge },
    { label: 'Texto normal, AAA', need: '7:1', ok: r.aaaNormal },
    { label: 'Texto grande, AAA', need: '4.5:1', ok: r.aaaLarge },
    { label: 'Íconos y bordes', need: '3:1', ok: r.nonText },
  ];

  return (
    <div className="flex flex-col gap-6">
      <h1 tabIndex={-1} className="text-2xl font-extrabold tracking-tight">Contrastes</h1>
      <p className="text-muted">
        Revisa si un texto se lee bien sobre un fondo según WCAG 2<WcagHelp />.
      </p>

      <section aria-labelledby="rev-t" className="card flex flex-col gap-4 p-4">
        <h2 id="rev-t" className="sec-title">Revisar un par</h2>
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1">
            <span className="text-sm font-semibold">Texto</span>
            <div className="flex flex-wrap gap-2">
              <ColorPicker value={fg} onChange={(h) => (setFg(h), setNote(''))} palette={hexes} label="Elegir texto" />
              <HexInput value={fg} onChange={(h) => (setFg(h), setNote(''))} label="Hex del texto" className="w-32" />
            </div>
          </div>
          <button type="button" className="btn" onClick={() => (setFg(bg), setBg(fg), setNote(''))}>
            Intercambiar
          </button>
          <div className="flex flex-col gap-1">
            <span className="text-sm font-semibold">Fondo</span>
            <div className="flex flex-wrap gap-2">
              <ColorPicker value={bg} onChange={(h) => (setBg(h), setNote(''))} palette={hexes} label="Elegir fondo" />
              <HexInput value={bg} onChange={(h) => (setBg(h), setNote(''))} label="Hex del fondo" className="w-32" />
            </div>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div data-muestra className="flex flex-col gap-3 rounded-xl border border-line p-5" style={{ background: bg, color: fg }}>
            <p className="text-sm">Texto normal: el veloz murciélago hindú comía feliz cardillo y kiwi.</p>
            <p className="text-2xl font-bold">Texto grande</p>
            <div className="flex items-center gap-3">
              <svg viewBox="0 0 24 24" className="size-8" fill="none" stroke={fg} strokeWidth="2" aria-hidden>
                <circle cx="12" cy="12" r="9" />
                <path d="M8 12l3 3 5-6" />
              </svg>
              <span className="rounded-lg border-2 px-3 py-1 text-sm font-semibold" style={{ borderColor: fg }}>Botón con borde</span>
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <p className="text-sm font-semibold text-muted">Relación de contraste</p>
            <p className="mono text-4xl font-bold" aria-live="polite">{formatRatio(r.ratio)}:1</p>
            <table className="w-full text-sm">
              <caption className="sr-only">Resultado según WCAG 2</caption>
              <thead>
                <tr className="text-left text-muted">
                  <th scope="col" className="py-1 font-semibold">Criterio</th>
                  <th scope="col" className="py-1 font-semibold">Pide</th>
                  <th scope="col" className="py-1 font-semibold">Resultado</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((x) => (
                  <tr key={x.label} className="border-t border-line">
                    <th scope="row" className="py-1.5 text-left font-normal">{x.label}</th>
                    <td className="mono">{x.need}</td>
                    <td><Verdict ok={x.ok} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn" onClick={() => adjust(4.5, 'AA')}>Ajustar texto a AA</button>
          <button type="button" className="btn" onClick={() => adjust(7, 'AAA')}>Ajustar texto a AAA</button>
        </div>
        <p className="text-sm text-muted">El ajuste cambia solo la luminosidad del texto, lo mínimo necesario; tono y saturación quedan igual.</p>
        <p aria-live="polite" className="text-sm font-semibold">{note}</p>
      </section>

      <section aria-labelledby="comb-t" className="card flex flex-col gap-3 p-4">
        <h2 id="comb-t" className="sec-title">Todas las combinaciones de la paleta</h2>
        {hexes.length < 2 ? (
          <p>Hacen falta al menos dos colores en la paleta.</p>
        ) : (
          <>
            <p className="text-sm text-muted">
              Filas: fondo. Columnas: texto. Cada celda muestra «Aa» con esa combinación y su relación WCAG 2<WcagHelp />. Toca una celda para revisarla arriba.
            </p>
            <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Tabla de combinaciones">
              <table className="border-separate border-spacing-1 text-sm">
                <caption className="sr-only">Contraste de cada color de texto sobre cada fondo</caption>
                <thead>
                  <tr>
                    <td />
                    {hexes.map((t) => (
                      <th key={t} scope="col" className="px-1 font-semibold">
                        <span className="flex flex-col items-center gap-1">
                          <span data-muestra className="size-5 rounded border border-line" style={{ background: t }} />
                          <span className="mono text-xs">{t}</span>
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {hexes.map((b) => (
                    <tr key={b}>
                      <th scope="row" className="pr-2 text-left">
                        <span className="flex items-center gap-1.5">
                          <span data-muestra className="size-5 rounded border border-line" style={{ background: b }} />
                          <span className="mono text-xs">{b}</span>
                        </span>
                      </th>
                      {hexes.map((t) => {
                        if (t === b) return <td key={t} className="text-center text-muted" aria-label="Mismo color">—</td>;
                        const ratio = wcag(t, b).ratio;
                        return (
                          <td key={t}>
                            <button
                              type="button"
                              className="flex w-20 flex-col overflow-hidden rounded-lg border border-line"
                              onClick={() => {
                                setFg(t);
                                setBg(b);
                                setNote('');
                                document.getElementById('rev-t')?.scrollIntoView({ behavior: 'smooth' });
                                toast(`Revisando ${t} sobre ${b}`);
                              }}
                            >
                              <span className="sr-only">Texto {t} sobre {b}:</span>
                              <span data-muestra className="py-2 text-center text-lg font-bold" style={{ background: b, color: t }}>Aa</span>
                              {/* El número va sobre el fondo de la página: siempre legible. */}
                              <span className="bg-surface py-0.5 text-center mono text-xs font-semibold">{formatRatio(ratio)}</span>
                              <span className={`bg-surface pb-1 text-center text-[11px] font-semibold ${ratio < 3 ? 'text-danger' : ''}`}>{level(ratio)}</span>
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
