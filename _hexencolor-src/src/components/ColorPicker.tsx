import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { hexToRgb, hsvToRgb, normalizeHex, rgbToHex, rgbToHsv } from '../lib/color/convert';
import { useDismiss } from '../lib/useDismiss';
import { HexInput } from './HexInput';

type HSV = { h: number; s: number; v: number };
const toHex = (c: HSV) => rgbToHex(hsvToRgb(c));
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/**
 * Selector de color propio: hex primero (seleccionado al abrir), área de saturación y brillo,
 * tono y los colores de la paleta. Funciona con mouse, dedo y teclado.
 */
export function ColorPicker({
  value,
  onChange,
  palette = [],
  label,
}: {
  value: string;
  onChange: (hex: string) => void;
  palette?: string[];
  label: string;
}) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => {
    setOpen(false);
    trigger.current?.focus();
  }, []);
  useDismiss(open, wrap, close);
  const id = useId();

  return (
    <div ref={wrap} className="relative inline-block">
      <button
        ref={trigger}
        type="button"
        className="btn gap-2 pl-1.5"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="size-7 rounded-md border border-line" style={{ background: value }} />
        {label}
      </button>
      {open && <PickerPanel id={id} value={value} onChange={onChange} palette={palette} onDone={close} />}
    </div>
  );
}

export function PickerPanel({ id, value, onChange, palette, onDone }: { id?: string; value: string; onChange: (hex: string) => void; palette: string[]; onDone: () => void }) {
  const [hsv, setHsv] = useState<HSV>(() => rgbToHsv(hexToRgb(value)));
  const hexRef = useRef<HTMLInputElement>(null);
  const area = useRef<HTMLDivElement>(null);

  // Si el valor cambia desde afuera (p. ej. el hex), se sincroniza sin perder el tono en grises.
  useEffect(() => {
    if (toHex(hsv) !== value) {
      const next = rgbToHsv(hexToRgb(value));
      setHsv((cur) => ({ ...next, h: next.s === 0 || next.v === 0 ? cur.h : next.h }));
    }
  }, [value]);
  useEffect(() => {
    hexRef.current?.focus();
    hexRef.current?.select();
  }, []);

  const set = (next: HSV) => {
    setHsv(next);
    onChange(toHex(next));
  };
  const fromPointer = (e: PointerEvent) => {
    const r = area.current!.getBoundingClientRect();
    set({ ...hsv, s: clamp01((e.clientX - r.left) / r.width), v: clamp01(1 - (e.clientY - r.top) / r.height) });
  };
  const onAreaKey = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 0.1 : 0.01;
    const d: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
    if (!d[e.key]) return;
    e.preventDefault();
    set({ ...hsv, s: clamp01(hsv.s + d[e.key][0]), v: clamp01(hsv.v + d[e.key][1]) });
  };

  return (
    <div id={id} role="group" aria-label="Selector de color" className="absolute top-full left-0 z-30 mt-2 flex w-72 flex-col gap-3 rounded-2xl border border-line-strong bg-surface p-3 shadow-2xl">
      <div className="flex items-center gap-2">
        <span data-muestra className="size-10 shrink-0 rounded-lg border border-line" style={{ background: toHex(hsv) }} />
        <HexInput ref={hexRef} label="Hex" value={toHex(hsv)} onChange={(h) => onChange(h)} className="flex-1" onKeyDown={(e) => e.key === 'Enter' && onDone()} />
      </div>
      <div
        ref={area}
        role="slider"
        tabIndex={0}
        aria-label="Saturación y brillo"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(hsv.s * 100)}
        aria-valuetext={`Saturación ${Math.round(hsv.s * 100)} %, brillo ${Math.round(hsv.v * 100)} %`}
        className="relative h-40 touch-none rounded-lg border border-line"
        style={{ background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, hsl(${hsv.h} 100% 50%))` }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          fromPointer(e);
        }}
        onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && fromPointer(e)}
        onKeyDown={onAreaKey}
      >
        <span
          className="pointer-events-none absolute size-4 -translate-x-1/2 translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_#000]"
          style={{ left: `${hsv.s * 100}%`, bottom: `${hsv.v * 100}%` }}
        />
      </div>
      <label className="flex flex-col gap-1 text-sm font-semibold">
        Tono
        <input
          type="range"
          min={0}
          max={359}
          value={Math.round(hsv.h)}
          aria-valuetext={`${Math.round(hsv.h)}°`}
          className="hue-range"
          onChange={(e) => set({ ...hsv, h: Number(e.target.value) })}
        />
      </label>
      {palette.length > 0 && (
        <div>
          <p className="mb-1 text-sm font-semibold">Colores de la paleta</p>
          <ul className="flex flex-wrap gap-1">
            {[...new Set(palette)].map((h) => (
              <li key={h}>
                <button type="button" aria-label={`Usar ${h}`} className="block size-7 rounded-md border border-line" style={{ background: h }} onClick={() => onChange(normalizeHex(h)!)} />
              </li>
            ))}
          </ul>
        </div>
      )}
      <button type="button" className="btn self-end" onClick={onDone}>Listo</button>
    </div>
  );
}
