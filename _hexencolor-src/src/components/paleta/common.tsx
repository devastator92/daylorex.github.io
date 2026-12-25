import type { ReactNode } from 'react';
import { useActive, useApp } from '../../state/store';
import { inkOn } from '../PaletteControls';
import { copy } from '../Toast';

/** Color en foco: el de vista previa (sin agregar), el seleccionado o el primero de la paleta. */
export function useFocusColor() {
  const p = useActive();
  const selectedId = useApp((s) => s.selectedId);
  const preview = useApp((s) => s.previewHex);
  const entry = p?.colors.find((c) => c.id === selectedId) ?? p?.colors[0] ?? null;
  return { hex: preview ?? entry?.hex ?? null, isPreview: !!preview, entry: preview ? null : entry, palette: p };
}

export function Section({ id, title, children, intro }: { id: string; title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-t`} className="card flex scroll-mt-40 flex-col gap-4 p-4 sm:p-5">
      <div className="flex flex-col gap-1">
        <h2 id={`${id}-t`} className="sec-title">{title}</h2>
        {intro && <p className="text-sm text-muted">{intro}</p>}
      </div>
      {children}
    </section>
  );
}

export function CopyCell({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <button
      type="button"
      className="flex flex-col items-start gap-0.5 rounded-xl border border-line bg-bg px-3 py-2 text-left hover:border-line-strong"
      onClick={() => copy(value.replace(/\u00a0/g, ' '), `${label} ${value}`)}
    >
      <span className="text-xs font-semibold text-muted">
        {label}
        {note ? ` · ${note}` : ''}
        <span className="sr-only">:</span>
      </span>
      <span className="mono text-sm font-semibold break-words">
        {value}
        <span className="sr-only">. Copiar</span>
      </span>
    </button>
  );
}

/** Fila de muestras que copian su hex al tocarlas. */
export function SwatchRow({ hexes, label, size = 'md' }: { hexes: string[]; label: string; size?: 'sm' | 'md' }) {
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label={label}>
      {hexes.map((h, i) => (
        <li key={i}>
          <button
            type="button"
            data-muestra
            className={`flex items-end justify-center rounded-lg border border-line pb-1 ${size === 'sm' ? 'h-10 w-12' : 'h-14 w-16'}`}
            style={{ background: h, color: inkOn(h) }}
            onClick={() => copy(h)}
            aria-label={`${h}. Copiar`}
          >
            <span className="mono text-[10px] font-semibold">{h.slice(1)}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function Chip({ hex }: { hex: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span data-muestra className="inline-block size-4 rounded border border-line align-middle" style={{ background: hex }} />
      <span className="mono text-sm">{hex}</span>
    </span>
  );
}
