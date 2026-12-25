import type { Palette } from '../../lib/palette/model';
import { useState } from 'react';
import { assignRoles, initials } from '../../lib/color/analysis';
import { Section, useFocusColor } from './common';

/** 7. Paleta en uso: página web, logo con las iniciales y pantalla de juego. */
export function InUse({ palette: shared }: { palette?: Palette } = {}) {
  const focus = useFocusColor();
  const palette = shared ?? focus.palette;
  const [shift, setShift] = useState(0);
  if (!palette || !palette.colors.length) return null;
  const hexes = [...new Set(palette.colors.map((c) => c.hex))];
  const r = assignRoles(hexes, shift);
  const name = palette.name || 'Mi paleta';
  const at = (i: number) => hexes[(i + shift) % hexes.length];

  return (
    <Section id="uso" title="Paleta en uso" intro="Ejemplos con los colores de la paleta. Las combinaciones se eligen solas buscando que el texto se lea.">
      <button type="button" className="btn self-start" onClick={() => setShift((s) => s + 1)}>Probar otra combinación</button>
      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        {/* Página web */}
        <figure className="flex flex-col gap-2">
          <div data-muestra aria-hidden="true" className="overflow-hidden rounded-xl border border-line" style={{ background: r.bg, color: r.text }}>
            <div className="flex items-center justify-between px-4 py-3" style={{ background: r.surface, color: r.onSurface }}>
              <span className="font-extrabold">{name}</span>
              <span className="flex gap-3 text-xs">
                <span>Inicio</span>
                <span>Servicios</span>
                <span>Contacto</span>
              </span>
            </div>
            <div className="flex flex-col gap-3 px-5 py-6">
              <p className="text-2xl leading-tight font-extrabold">Un titular para tu proyecto</p>
              <p className="text-sm opacity-90">Así se verían los textos, los botones y las tarjetas con esta paleta.</p>
              <span className="w-fit rounded-lg px-4 py-2 text-sm font-bold" style={{ background: r.accent, color: r.onAccent }}>
                Empezar
              </span>
              <div className="grid grid-cols-3 gap-2 pt-2">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="rounded-lg p-2 text-xs" style={{ border: `2px solid ${at(i)}` }}>
                    <span className="mb-1 block h-6 rounded" style={{ background: at(i) }} />
                    Tarjeta {i + 1}
                  </div>
                ))}
              </div>
            </div>
          </div>
          <figcaption className="text-sm text-muted">Página web</figcaption>
        </figure>
        <div className="flex flex-col gap-4">
          {/* Logo */}
          <figure className="flex flex-col gap-2">
            <div data-muestra aria-hidden="true" className="flex aspect-[4/3] items-center justify-center rounded-xl border border-line" style={{ background: r.bg }}>
              <div className="flex size-24 items-center justify-center rounded-[28%] text-4xl font-extrabold tracking-tight" style={{ background: r.accent, color: r.onAccent, boxShadow: `0 0 0 6px ${r.bg}, 0 0 0 10px ${r.surface}` }}>
                {initials(name)}
              </div>
            </div>
            <figcaption className="text-sm text-muted">Logo con las iniciales de «{name}»</figcaption>
          </figure>
          {/* Pantalla de juego */}
          <figure className="flex flex-col gap-2">
            <div data-muestra aria-hidden="true" className="relative aspect-video overflow-hidden rounded-xl border border-line" style={{ background: r.bg }}>
              <div className="absolute top-2 left-2 rounded px-2 py-0.5 text-xs font-bold" style={{ background: r.surface, color: r.onSurface }}>
                ★ 1250 · ♥♥♥
              </div>
              <div className="absolute inset-x-0 bottom-0 h-1/4" style={{ background: r.surface }} />
              <div className="absolute bottom-1/4 left-[12%] h-[22%] w-[18%]" style={{ background: at(1) }} />
              <div className="absolute bottom-1/4 left-[60%] h-[35%] w-[14%]" style={{ background: at(2) }} />
              <div className="absolute bottom-1/4 left-[38%] size-[12%] rounded-sm" style={{ background: r.accent }} />
              {[20, 30, 75].map((x) => (
                <span key={x} className="absolute top-[30%] size-[5%] rounded-full" style={{ left: `${x}%`, background: at(3) }} />
              ))}
            </div>
            <figcaption className="text-sm text-muted">Pantalla de juego</figcaption>
          </figure>
        </div>
      </div>
    </Section>
  );
}
