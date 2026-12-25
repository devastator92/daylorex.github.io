import { useCallback, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { ColorPicker } from '../components/ColorPicker';
import { Range } from '../components/Controls';
import { HexInput } from '../components/HexInput';
import { downloadPng, ExportBar, RenderPreview, useSize } from '../components/RenderPreview';
import { copy } from '../components/Toast';
import { meshCss, paintMesh, type Mesh, type MeshPoint } from '../lib/render/gradient';
import { newId } from '../lib/palette/model';
import { useStoredDoc } from '../lib/useStoredDoc';
import { useActive } from '../state/store';

const HEX = /^#[0-9A-F]{6}$/;
const validMesh = (m: Mesh) => HEX.test(m.base) && Array.isArray(m.points) && m.points.every((p) => HEX.test(p.hex) && [p.x, p.y, p.size].every(Number.isFinite));
const clamp = (v: number) => Math.round(Math.min(100, Math.max(0, v)) * 10) / 10;

/** Reparte los colores en posiciones fijas y agradables (ángulo áureo). */
export const meshFrom = (hexes: string[]): MeshPoint[] =>
  hexes.map((hex, i) => {
    const a = i * 2.39996;
    const r = hexes.length === 1 ? 0 : 18 + (i % 3) * 10;
    return { id: newId(), hex, x: clamp(50 + Math.cos(a) * r * 1.3), y: clamp(50 + Math.sin(a) * r), size: 55 };
  });

export function MallasPage() {
  const p = useActive();
  const palette = [...new Set(p?.colors.map((c) => c.hex) ?? [])];
  const [m, setM] = useStoredDoc<Mesh>(
    'mallas',
    () => {
      const cs = palette.length ? palette : ['#1E4FFF', '#FF2D2D', '#00F2FE'];
      return { id: 'actual', base: cs[0], points: meshFrom(cs.slice(1, 6).length ? cs.slice(1, 6) : cs) };
    },
    validMesh,
  );
  const [sel, setSel] = useState<string | null>(null);
  const [size, setSize] = useSize();
  const drag = useRef<string | null>(null);
  const paint = useCallback((ctx: CanvasRenderingContext2D, w: number, h: number) => paintMesh(ctx, w, h, m), [m]);
  const css = meshCss(m);
  const selected = m.points.find((x) => x.id === sel) ?? m.points[0] ?? null;
  const setPoint = (id: string, patch: Partial<MeshPoint>) => setM((x) => ({ ...x, points: x.points.map((pt) => (pt.id === id ? { ...pt, ...patch } : pt)) }));

  const moveTo = (id: string, e: PointerEvent) => {
    const r = (e.currentTarget as HTMLElement).closest('[data-lienzo]')!.getBoundingClientRect();
    setPoint(id, { x: clamp(((e.clientX - r.left) / r.width) * 100), y: clamp(((e.clientY - r.top) / r.height) * 100) });
  };
  const onKey = (pt: MeshPoint, e: KeyboardEvent) => {
    const s = e.shiftKey ? 5 : 1;
    const d = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key];
    if (!d) return;
    e.preventDefault();
    setPoint(pt.id, { x: clamp(pt.x + d[0]), y: clamp(pt.y + d[1]) });
  };

  return (
    <div className="flex flex-col gap-6">
      <h1 tabIndex={-1} className="text-2xl font-extrabold tracking-tight">Gradientes de malla</h1>
      <p className="text-muted">
        Manchas de color que se funden sobre un color base. Arrastra los puntos con el mouse o el dedo, o enfócalos y muévelos con las flechas (Mayús para saltos de 5). Se guardan solos en este navegador.
      </p>

      <RenderPreview paint={paint} size={size} label="Vista previa del gradiente de malla">
          <ul aria-label="Puntos de la malla">
            {m.points.map((pt, i) => (
              <li key={pt.id}>
                <button
                  type="button"
                  className={`absolute size-7 -translate-x-1/2 -translate-y-1/2 touch-none rounded-full border-2 shadow-[0_0_0_2px_rgba(0,0,0,0.6)] ${selected?.id === pt.id ? 'scale-125 border-white' : 'border-white/80'}`}
                  style={{ left: `${pt.x}%`, top: `${pt.y}%`, background: pt.hex }}
                  aria-label={`Punto ${i + 1}, ${pt.hex}, en ${Math.round(pt.x)} % horizontal y ${Math.round(pt.y)} % vertical`}
                  aria-pressed={selected?.id === pt.id}
                  onClick={() => setSel(pt.id)}
                  onKeyDown={(e) => onKey(pt, e)}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    drag.current = pt.id;
                    setSel(pt.id);
                  }}
                  onPointerMove={(e) => drag.current === pt.id && moveTo(pt.id, e)}
                  onPointerUp={() => (drag.current = null)}
                  onPointerCancel={() => (drag.current = null)}
                />
              </li>
            ))}
          </ul>
      </RenderPreview>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="card flex flex-col gap-3 p-4" aria-labelledby="punto-t">
          <h2 id="punto-t" className="sec-title">{selected ? `Punto ${m.points.indexOf(selected) + 1}` : 'Sin puntos'}</h2>
          {selected && (
            <>
              <div className="flex flex-wrap items-center gap-3">
                <ColorPicker value={selected.hex} onChange={(hex) => setPoint(selected.id, { hex })} palette={palette} label="Color del punto" />
                <HexInput value={selected.hex} onChange={(hex) => setPoint(selected.id, { hex })} label="Hex del punto" className="w-32" />
              </div>
              <Range label="Tamaño" value={selected.size} min={5} max={120} unit="%" onChange={(size) => setPoint(selected.id, { size })} />
              <div className="flex flex-wrap gap-4">
                <Range label="Horizontal" value={selected.x} min={0} max={100} step={0.5} unit="%" onChange={(x) => setPoint(selected.id, { x })} />
                <Range label="Vertical" value={selected.y} min={0} max={100} step={0.5} unit="%" onChange={(y) => setPoint(selected.id, { y })} />
              </div>
              <button type="button" className="btn-danger self-start" onClick={() => (setM((x) => ({ ...x, points: x.points.filter((q) => q.id !== selected.id) })), setSel(null))}>
                Quitar punto
              </button>
            </>
          )}
        </section>
        <section className="card flex flex-col gap-3 p-4" aria-labelledby="malla-t">
          <h2 id="malla-t" className="sec-title">Malla</h2>
          <div className="flex flex-wrap items-center gap-3">
            <ColorPicker value={m.base} onChange={(base) => setM((x) => ({ ...x, base }))} palette={palette} label="Color base" />
            <HexInput value={m.base} onChange={(base) => setM((x) => ({ ...x, base }))} label="Hex del color base" className="w-32" />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn"
              onClick={() => {
                const pt = { id: newId(), hex: palette.find((h) => !m.points.some((q) => q.hex === h)) ?? '#FFFFFF', x: 50, y: 50, size: 45 };
                setM((x) => ({ ...x, points: [...x.points, pt] }));
                setSel(pt.id);
              }}
            >
              Agregar punto
            </button>
            <button type="button" className="btn" disabled={!palette.length} onClick={() => setM((x) => ({ ...x, base: palette[0], points: meshFrom(palette.length > 1 ? palette.slice(1) : palette) }))}>
              Usar colores de la paleta
            </button>
          </div>
        </section>
      </div>

      <section className="card flex flex-col gap-3 p-4" aria-labelledby="mexp-t">
        <h2 id="mexp-t" className="sec-title">Exportar</h2>
        <pre className="mono max-h-64 overflow-auto rounded-lg border border-line bg-bg p-3 text-sm whitespace-pre-wrap break-all" tabIndex={0} aria-label="CSS de la malla">
          {css}
        </pre>
        <ExportBar size={size} setSize={setSize} onPng={() => downloadPng(paint, size, 'malla')} extra={<button type="button" className="btn" onClick={() => copy(css, 'CSS de la malla')}>Copiar CSS</button>} />
        <p className="text-sm text-muted">El tamaño de cada mancha es un porcentaje del ancho y del alto, así el CSS y el PNG se ven igual en cualquier proporción.</p>
      </section>
    </div>
  );
}
