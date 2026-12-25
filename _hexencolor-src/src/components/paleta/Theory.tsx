import type { Palette } from '../../lib/palette/model';
import { useState } from 'react';
import { lightnessBand, opposingPairs, readablePairs, rule603010, saturationBand, warmth } from '../../lib/color/analysis';
import { formatRatio } from '../../lib/color/contrast';
import { perceivedLightness } from '../../lib/color/sort';
import { simulate, type Deficiency } from '../../lib/color/vision';
import { Chip, Section, useFocusColor } from './common';

function Group({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="flex flex-col gap-1">
      <p className="text-sm font-semibold">
        {title} <span className="font-normal text-muted">({items.length})</span>
      </p>
      <div className="flex flex-wrap gap-x-3 gap-y-1">{items.length ? items.map((h) => <Chip key={h} hex={h} />) : <span className="text-sm text-muted">Ninguno</span>}</div>
    </div>
  );
}

const SIMS: { id: Deficiency | 'normal'; label: string; note: string }[] = [
  { id: 'normal', label: 'Visión típica', note: '' },
  { id: 'protanopia', label: 'Protanopia', note: 'sin conos para el rojo' },
  { id: 'deuteranopia', label: 'Deuteranopia', note: 'sin conos para el verde' },
  { id: 'tritanopia', label: 'Tritanopia', note: 'sin conos para el azul' },
];

/** 6. Análisis de la paleta según la teoría del color. */
export function Theory({ palette: shared }: { palette?: Palette } = {}) {
  const focus = useFocusColor();
  const palette = shared ?? focus.palette;
  const [shift, setShift] = useState(0);
  if (!palette || !palette.colors.length) return null;
  const hexes = [...new Set(palette.colors.map((c) => c.hex))];
  const byBand = (f: (h: string) => string, v: string) => hexes.filter((h) => f(h) === v);
  const opp = opposingPairs(hexes);
  const pairs = readablePairs(hexes).slice(0, 9);
  const rule = rule603010(hexes, shift);

  return (
    <Section id="teoria" title="Análisis según la teoría">
      <div className="flex flex-col gap-2">
        <h3 className="font-semibold">Claro y oscuro</h3>
        <div className="relative h-10 rounded-lg border border-line" style={{ background: 'linear-gradient(to right, #000, #fff)' }} role="img" aria-label="Luminosidad percibida de cada color, de oscuro a claro">
          {hexes.map((h) => (
            <span
              key={h}
              className="absolute top-1/2 size-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_#000]"
              style={{ left: `${perceivedLightness(h) * 100}%`, background: h }}
            />
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <Group title="Oscuros" items={byBand(lightnessBand, 'oscuro')} />
          <Group title="Medios" items={byBand(lightnessBand, 'medio')} />
          <Group title="Claros" items={byBand(lightnessBand, 'claro')} />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <h3 className="font-semibold">Cálido y frío</h3>
        <div className="grid gap-3 sm:grid-cols-3">
          <Group title="Cálidos" items={byBand(warmth, 'cálido')} />
          <Group title="Fríos" items={byBand(warmth, 'frío')} />
          <Group title="Neutros" items={byBand(warmth, 'neutro')} />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <h3 className="font-semibold">Tonos opuestos</h3>
        {opp.length ? (
          <ul className="flex flex-wrap gap-x-6 gap-y-1">
            {opp.map(([a, b]) => (
              <li key={a + b} className="flex items-center gap-2">
                <Chip hex={a} /> ↔ <Chip hex={b} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">No hay parejas de tonos casi opuestos (150° a 210°). La paleta es más armónica que contrastada.</p>
        )}
      </div>
      <div className="flex flex-col gap-2">
        <h3 className="font-semibold">Saturación</h3>
        <div className="grid gap-3 sm:grid-cols-3">
          <Group title="Intensos" items={byBand(saturationBand, 'intenso')} />
          <Group title="Moderados" items={byBand(saturationBand, 'moderado')} />
          <Group title="Apagados" items={byBand(saturationBand, 'apagado')} />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <h3 className="font-semibold">Parejas legibles</h3>
        {pairs.length ? (
          <ul className="grid gap-2 sm:grid-cols-3">
            {pairs.map((p) => (
              <li key={p.a + p.b} data-muestra className="flex items-center justify-between rounded-lg border border-line px-3 py-2 font-semibold" style={{ background: p.a, color: p.b }}>
                <span>Texto de ejemplo</span>
                <span className="mono text-sm">{formatRatio(p.ratio)}:1</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">Ninguna pareja llega a 4.5:1. Agrega un color muy claro o muy oscuro para texto.</p>
        )}
      </div>
      <div className="flex flex-col gap-2">
        <h3 className="font-semibold">Simulación de daltonismo</h3>
        <ul className="flex flex-col gap-2">
          {SIMS.map((s) => (
            <li key={s.id} className="grid items-center gap-2 sm:grid-cols-[12rem_1fr]">
              <span className="text-sm">
                <strong>{s.label}</strong>
                {s.note && <span className="text-muted"> · {s.note}</span>}
              </span>
              <div data-muestra className="flex h-10 overflow-hidden rounded-lg border border-line" role="img" aria-label={`${s.label}: ${hexes.map((h) => (s.id === 'normal' ? h : simulate(h, s.id))).join(', ')}`}>
                {hexes.map((h) => (
                  <span key={h} className="flex-1" style={{ background: s.id === 'normal' ? h : simulate(h, s.id) }} />
                ))}
              </div>
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-semibold">Regla 60-30-10</h3>
          <button type="button" className="btn min-h-9 text-sm" onClick={() => setShift((s) => s + 1)}>Otra combinación</button>
        </div>
        <p className="text-sm text-muted">60 % para un color de fondo, 30 % para uno secundario y 10 % para el acento más intenso.</p>
        <div data-muestra className="flex h-14 overflow-hidden rounded-lg border border-line" role="img" aria-label={rule.map((r) => `${r.share} % ${r.hex}`).join(', ')}>
          {rule.map((r) => (
            <span key={r.share} style={{ width: `${r.share}%`, background: r.hex }} />
          ))}
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-1">
          {rule.map((r) => (
            <span key={r.share} className="text-sm">
              <strong>{r.share} %</strong> <Chip hex={r.hex} />
            </span>
          ))}
        </div>
      </div>
    </Section>
  );
}
