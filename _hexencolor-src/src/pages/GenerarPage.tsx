import { useId, useState } from 'react';
import { SwatchGrid } from '../components/PaletteControls';
import { HARMONIES, type HarmonyKind, type Wheel } from '../lib/color/harmony';
import { generate } from '../lib/palette/model';
import { store, useActive } from '../state/store';

export function GenerarPage() {
  const p = useActive();
  const [kind, setKind] = useState<HarmonyKind>('triadica');
  const [count, setCount] = useState(5);
  const [wheel, setWheel] = useState<Wheel>('rgb');
  const id = useId();
  const locked = p?.colors.filter((c) => c.locked).length ?? 0;
  const info = HARMONIES.find((h) => h.id === kind)!;

  return (
    <div className="flex flex-col gap-6">
      <h1 tabIndex={-1} className="text-2xl font-extrabold tracking-tight">Generar</h1>
      <div className="card flex flex-col gap-4 p-4">
        <div className="flex flex-wrap items-end gap-4">
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Armonía
            <select className="field font-normal" value={kind} onChange={(e) => setKind(e.target.value as HarmonyKind)}>
              {HARMONIES.map((h) => (
                <option key={h.id} value={h.id}>{h.nombre}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Cantidad
            <input
              type="number"
              min={1}
              max={48}
              className="field w-24 font-normal"
              value={count}
              onChange={(e) => setCount(Math.max(1, Math.min(48, Number(e.target.value) || 1)))}
            />
          </label>
          <fieldset className="flex flex-col gap-1">
            <legend className="text-sm font-semibold">Rueda</legend>
            <div className="flex gap-3 pt-1">
              {(['rgb', 'ryb'] as const).map((w) => (
                <label key={w} className="flex min-h-10 items-center gap-2 text-sm">
                  <input type="radio" name={`${id}-rueda`} checked={wheel === w} onChange={() => setWheel(w)} />
                  {w === 'rgb' ? 'Digital (RGB)' : 'De pintor (RYB)'}
                </label>
              ))}
            </div>
          </fieldset>
          <button type="button" className="btn-primary" onClick={() => p && store.edit((s) => ({ ...s, colors: generate(s.colors, kind, count, wheel) }))}>
            Generar
          </button>
        </div>
        <p className="text-sm text-muted">{info.uso}</p>
        <p className="text-sm">
          {locked
            ? `Se respetan ${locked === 1 ? 'el color bloqueado' : `los ${locked} colores bloqueados`}; el primero sirve de base.`
            : 'Sin colores bloqueados, la base es al azar. Bloquea un color para usarlo como base.'}{' '}
          Puedes deshacer el cambio.
        </p>
      </div>
      <SwatchGrid />
    </div>
  );
}
