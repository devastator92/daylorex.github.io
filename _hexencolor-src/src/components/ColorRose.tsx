import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { hsvToRgb, rgbToHex } from '../lib/color/convert';
import { useColorName } from '../lib/names-loader';

export type HSV = { h: number; s: number; v: number };
const SIZE = 220;
const R = SIZE / 2;

export const hsvHex = (c: HSV) => rgbToHex(hsvToRgb(c));

/**
 * Rosa cromática: el ángulo es el tono (rojo arriba, en sentido horario)
 * y la distancia al centro, la saturación. El brillo va en un control aparte.
 */
export function ColorRose({ value, onChange, onClose, id }: { value: HSV; onChange: (c: HSV) => void; onClose: () => void; id: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const hex = hsvHex(value);
  const name = useColorName(hex);

  useEffect(() => {
    const ctx = canvas.current!.getContext('2d')!;
    const img = ctx.createImageData(SIZE, SIZE);
    for (let y = 0; y < SIZE; y++)
      for (let x = 0; x < SIZE; x++) {
        const dx = x + 0.5 - R, dy = y + 0.5 - R;
        const d = Math.hypot(dx, dy);
        const k = (y * SIZE + x) * 4;
        if (d > R) continue;
        const h = ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360;
        const { r, g, b } = hsvToRgb({ h, s: Math.min(1, d / R), v: value.v });
        img.data[k] = r;
        img.data[k + 1] = g;
        img.data[k + 2] = b;
        img.data[k + 3] = d > R - 1 ? Math.round((R - d) * 255) : 255;
      }
    ctx.putImageData(img, 0, 0);
  }, [value.v]);

  const fromPointer = (e: PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    const dx = ((e.clientX - r.left) / r.width) * SIZE - R;
    const dy = ((e.clientY - r.top) / r.height) * SIZE - R;
    onChange({ ...value, h: ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360, s: Math.min(1, Math.hypot(dx, dy) / R) });
  };
  const onKey = (e: KeyboardEvent) => {
    const big = e.shiftKey;
    const moves: Record<string, Partial<HSV>> = {
      ArrowLeft: { h: (value.h - (big ? 15 : 5) + 360) % 360 },
      ArrowRight: { h: (value.h + (big ? 15 : 5)) % 360 },
      ArrowUp: { s: Math.min(1, value.s + (big ? 0.15 : 0.05)) },
      ArrowDown: { s: Math.max(0, value.s - (big ? 0.15 : 0.05)) },
    };
    if (!moves[e.key]) return;
    e.preventDefault();
    onChange({ ...value, ...moves[e.key] });
  };

  const a = (value.h * Math.PI) / 180;
  const mx = 50 + Math.sin(a) * value.s * 50;
  const my = 50 - Math.cos(a) * value.s * 50;

  return (
    <div id={id} role="group" aria-label="Rosa cromática" className="mt-2 flex w-full max-w-[19rem] flex-col items-center gap-3 rounded-2xl border border-line-strong bg-surface p-4 shadow-2xl">
      <div
        role="slider"
        tabIndex={0}
        aria-label="Tono y saturación"
        aria-valuemin={0}
        aria-valuemax={359}
        aria-valuenow={Math.round(value.h)}
        aria-valuetext={`Tono ${Math.round(value.h)}°, saturación ${Math.round(value.s * 100)} %`}
        className="relative aspect-square w-[220px] max-w-full touch-none rounded-full"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          fromPointer(e);
        }}
        onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && fromPointer(e)}
        onKeyDown={onKey}
      >
        <canvas ref={canvas} width={SIZE} height={SIZE} className="size-full rounded-full" aria-hidden="true" />
        <span
          className="pointer-events-none absolute size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1.5px_#000]"
          style={{ left: `${mx}%`, top: `${my}%`, background: hex }}
        />
      </div>
      <label className="flex w-full flex-col gap-1 text-sm font-semibold">
        Brillo
        <input
          type="range"
          min={0}
          max={100}
          value={Math.round(value.v * 100)}
          aria-valuetext={`${Math.round(value.v * 100)} %`}
          className="bright-range"
          style={{ background: `linear-gradient(to right, #000, ${hsvHex({ ...value, v: 1 })})` }}
          onChange={(e) => onChange({ ...value, v: Number(e.target.value) / 100 })}
        />
      </label>
      <div className="flex w-full items-center gap-3" aria-live="polite">
        <span data-muestra className="size-10 shrink-0 rounded-lg border border-line" style={{ background: hex }} />
        <div className="min-w-0 flex-1">
          <p className="mono font-bold">{hex}</p>
          <p className="truncate text-sm text-muted">{name ? `${name.name} · ${name.exact ? 'exacto' : 'aproximado'} · ${name.family}` : 'Buscando nombre…'}</p>
        </div>
      </div>
      <button type="button" className="btn self-end" onClick={onClose}>Cerrar rueda</button>
    </div>
  );
}
