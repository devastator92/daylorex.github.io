import { useCallback } from 'react';
import { Radios, Range } from '../components/Controls';
import { ColorPicker } from '../components/ColorPicker';
import { HexInput } from '../components/HexInput';
import { IconTrash } from '../components/icons';
import { downloadPng, ExportBar, RenderPreview, useSize } from '../components/RenderPreview';
import { copy } from '../components/Toast';
import { gradientCss, paintGradient, type Gradient, type GradientType, type Interp, type Stop } from '../lib/render/gradient';
import { newId } from '../lib/palette/model';
import { useStoredDoc } from '../lib/useStoredDoc';
import { useActive } from '../state/store';

const TYPES: { id: GradientType; nombre: string }[] = [
  { id: 'lineal', nombre: 'Lineal' },
  { id: 'radial', nombre: 'Radial' },
  { id: 'conico', nombre: 'Cónico' },
];

export const spread = (hexes: string[]): Stop[] => hexes.map((hex, i) => ({ id: newId(), hex, pos: hexes.length === 1 ? 0 : Math.round((i / (hexes.length - 1)) * 1000) / 10 }));

const validGradient = (g: Gradient) => Array.isArray(g.stops) && g.stops.length >= 2 && g.stops.every((s) => /^#[0-9A-F]{6}$/.test(s.hex) && Number.isFinite(s.pos));

export function DegradadosPage() {
  const p = useActive();
  const palette = [...new Set(p?.colors.map((c) => c.hex) ?? [])];
  const [g, setG] = useStoredDoc<Gradient>(
    'degradados',
    () => ({ id: 'actual', type: 'lineal', angle: 90, cx: 50, cy: 50, interp: 'oklab', stops: spread(palette.length >= 2 ? palette.slice(0, 3) : ['#1E4FFF', '#00F2FE']) }),
    validGradient,
  );
  const [size, setSize] = useSize();
  const set = (patch: Partial<Gradient>) => setG((x) => ({ ...x, ...patch }));
  const setStop = (id: string, patch: Partial<Stop>) => setG((x) => ({ ...x, stops: x.stops.map((s) => (s.id === id ? { ...s, ...patch } : s)) }));
  const paint = useCallback((ctx: CanvasRenderingContext2D, w: number, h: number) => paintGradient(ctx, w, h, g), [g]);
  const css = gradientCss(g);
  const stops = [...g.stops].sort((a, b) => a.pos - b.pos);

  const addStop = () => {
    // Nueva parada en el hueco más grande.
    let gap = 0;
    let at = 50;
    for (let i = 0; i < stops.length - 1; i++) if (stops[i + 1].pos - stops[i].pos > gap) (gap = stops[i + 1].pos - stops[i].pos), (at = (stops[i].pos + stops[i + 1].pos) / 2);
    const hex = palette.find((h) => !g.stops.some((s) => s.hex === h)) ?? '#FFFFFF';
    setG((x) => ({ ...x, stops: [...x.stops, { id: newId(), hex, pos: Math.round(at * 10) / 10 }] }));
  };

  return (
    <div className="flex flex-col gap-6">
      <h1 tabIndex={-1} className="text-2xl font-extrabold tracking-tight">Degradados</h1>
      <p className="text-muted">Lineales, radiales y cónicos, con todas las paradas que quieras. Se guardan solos en este navegador.</p>

      <RenderPreview paint={paint} size={size} label={`Vista previa del degradado ${TYPES.find((t) => t.id === g.type)!.nombre.toLowerCase()}`} />

      <div className="card flex flex-col gap-4 p-4">
        <div className="flex flex-wrap gap-4">
          <Radios legend="Tipo" value={g.type} options={TYPES} onChange={(type) => set({ type })} />
          <Radios<Interp> legend="Interpolación" value={g.interp} options={[{ id: 'oklab', nombre: 'OKLab' }, { id: 'rgb', nombre: 'RGB' }]} onChange={(interp) => set({ interp })} />
        </div>
        <p className="text-sm text-muted">OKLab pasa de un color a otro sin zonas grises ni apagadas; RGB es la mezcla clásica de los navegadores.</p>
        <div className="flex flex-wrap gap-4">
          {g.type !== 'radial' && <Range label="Ángulo" value={g.angle} min={0} max={360} unit="°" onChange={(angle) => set({ angle })} />}
          {g.type !== 'lineal' && (
            <>
              <Range label="Centro horizontal" value={g.cx} min={0} max={100} unit="%" onChange={(cx) => set({ cx })} />
              <Range label="Centro vertical" value={g.cy} min={0} max={100} unit="%" onChange={(cy) => set({ cy })} />
            </>
          )}
        </div>
      </div>

      <section className="card flex flex-col gap-3 p-4" aria-labelledby="paradas-t">
        <h2 id="paradas-t" className="sec-title">Paradas</h2>
        <ol className="flex flex-col gap-2" aria-label="Paradas del degradado">
          {stops.map((s, i) => (
            <li key={s.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-bg p-2">
              <ColorPicker value={s.hex} onChange={(hex) => setStop(s.id, { hex })} palette={palette} label={`Color ${i + 1}`} />
              <HexInput value={s.hex} onChange={(hex) => setStop(s.id, { hex })} label={`Hex de la parada ${i + 1}`} className="w-32" />
              <Range label={`Posición de la parada ${i + 1}`} value={s.pos} min={0} max={100} step={0.5} unit="%" onChange={(pos) => setStop(s.id, { pos })} />
              <button
                type="button"
                className="btn-icon"
                disabled={g.stops.length <= 2}
                onClick={() => setG((x) => ({ ...x, stops: x.stops.filter((y) => y.id !== s.id) }))}
                aria-label={`Quitar parada ${i + 1}`}
              >
                <IconTrash />
              </button>
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn" onClick={addStop}>Agregar parada</button>
          <button type="button" className="btn" disabled={!palette.length} onClick={() => set({ stops: spread(palette.length === 1 ? [palette[0], palette[0]] : palette) })}>
            Usar colores de la paleta
          </button>
          <button type="button" className="btn" onClick={() => set({ stops: g.stops.map((s) => ({ ...s, pos: 100 - s.pos })) })}>Invertir</button>
        </div>
      </section>

      <section className="card flex flex-col gap-3 p-4" aria-labelledby="exp-t">
        <h2 id="exp-t" className="sec-title">Exportar</h2>
        <pre className="mono overflow-x-auto rounded-lg border border-line bg-bg p-3 text-sm whitespace-pre-wrap break-all" tabIndex={0} aria-label="CSS del degradado">
          background: {css};
        </pre>
        <ExportBar
          size={size}
          setSize={setSize}
          onPng={() => downloadPng(paint, size, 'degradado')}
          extra={<button type="button" className="btn" onClick={() => copy(`background: ${css};`, 'CSS del degradado')}>Copiar CSS</button>}
        />
        <p className="text-sm text-muted">El PNG se dibuja igual que la vista previa, al tamaño elegido.</p>
      </section>
    </div>
  );
}
