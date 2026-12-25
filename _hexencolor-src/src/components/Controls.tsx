import { useId } from 'react';

export function Radios<T extends string>({ legend, value, options, onChange }: { legend: string; value: T; options: { id: T; nombre: string }[]; onChange: (v: T) => void }) {
  const id = useId();
  return (
    <fieldset className="flex flex-col gap-1">
      <legend className="text-sm font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-1 rounded-lg border border-line-strong p-0.5">
        {options.map((o) => (
          <label key={o.id} className="flex min-h-9 cursor-pointer items-center rounded-md px-2.5 text-sm font-semibold has-checked:bg-text has-checked:text-bg has-focus-visible:outline-2 has-focus-visible:outline-text">
            <input type="radio" name={id} className="sr-only" checked={value === o.id} onChange={() => onChange(o.id)} />
            {o.nombre}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Range({ label, value, min, max, step = 1, unit, onChange }: { label: string; value: number; min: number; max: number; step?: number; unit: string; onChange: (v: number) => void }) {
  return (
    <label className="flex min-w-40 flex-1 flex-col gap-1 text-sm font-semibold">
      <span>
        {label}: <span className="mono font-normal">{value}{unit}</span>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}
