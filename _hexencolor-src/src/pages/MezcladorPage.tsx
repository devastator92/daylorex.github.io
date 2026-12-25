import { useId, useState } from 'react';
import { ColorPicker } from '../components/ColorPicker';
import { HexInput } from '../components/HexInput';
import { IconTrash } from '../components/icons';
import { inkOn } from '../components/PaletteControls';
import { CopyCell, SwatchRow } from '../components/paleta/common';
import { MIX_MODES, mixColors, mixSteps, type MixMode } from '../lib/color/mix';
import { valuesOf } from '../lib/format';
import { useColorName } from '../lib/names-loader';
import { newId } from '../lib/palette/model';
import { go } from '../lib/router';
import { store, useActive } from '../state/store';

type Item = { id: string; hex: string; amount: number };

export function MezcladorPage() {
  const p = useActive();
  const palette = p?.colors.map((c) => c.hex) ?? [];
  const [items, setItems] = useState<Item[]>(() => {
    const seed = palette.length >= 2 ? palette.slice(0, 2) : ['#FF2D2D', '#FFBF00'];
    return seed.map((hex) => ({ id: newId(), hex, amount: 50 }));
  });
  const [mode, setMode] = useState<MixMode>('rgb');
  const id = useId();
  const result = mixColors(items, mode);
  const name = useColorName(result);
  const total = items.reduce((s, i) => s + i.amount, 0);
  const set = (itemId: string, patch: Partial<Item>) => setItems((list) => list.map((i) => (i.id === itemId ? { ...i, ...patch } : i)));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <h1 tabIndex={-1} className="text-2xl font-extrabold tracking-tight">Mezclador</h1>
        <fieldset className="flex flex-wrap justify-start gap-1 rounded-lg sm:justify-end border border-line-strong p-0.5">
          <legend className="sr-only">Modo de mezcla</legend>
          {MIX_MODES.map((m) => (
            <label key={m.id} className="flex min-h-9 cursor-pointer items-center rounded-md px-2.5 text-sm font-semibold has-checked:bg-text has-checked:text-bg has-focus-visible:outline-2 has-focus-visible:outline-text">
              <input type="radio" name={`${id}-modo`} className="sr-only" checked={mode === m.id} onChange={() => setMode(m.id)} />
              {m.nombre}
            </label>
          ))}
        </fieldset>
      </div>

      {/* Resultado grande arriba */}
      <section aria-labelledby={`${id}-res`} className="card overflow-hidden">
        <h2 id={`${id}-res`} className="sr-only">Resultado</h2>
        {result ? (
          <>
            <div data-muestra className="flex min-h-48 flex-col justify-end gap-1 p-5" style={{ background: result, color: inkOn(result) }}>
              <p className="mono text-3xl font-bold">{result}</p>
              <p className="text-sm font-semibold">{name ? `${name.name} · ${name.exact ? 'exacto' : 'aproximado'} · ${name.family}` : 'Buscando nombre…'}</p>
            </div>
            <div className="flex flex-col gap-3 p-4">
              <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
                <CopyCell label="Hex" value={result} />
                <CopyCell label="RGB" value={valuesOf(result).rgb} />
                <CopyCell label="HSL" value={valuesOf(result).hsl} />
                <CopyCell label="CMYK" value={valuesOf(result).cmyk} note="aprox." />
              </div>
              <button
                type="button"
                className="btn self-start"
                onClick={() => {
                  store.setPreview(result);
                  go('paleta', 'info');
                }}
              >
                Información del color
              </button>
            </div>
          </>
        ) : (
          <p className="p-5">Sube la cantidad de al menos un color para ver la mezcla.</p>
        )}
      </section>

      {/* Barra de proporciones */}
      <div className="flex flex-col gap-1">
        <p className="text-sm font-semibold">Proporciones</p>
        <div data-muestra className="flex h-8 overflow-hidden rounded-lg border border-line" role="img" aria-label={items.map((i) => `${i.hex} ${total ? Math.round((i.amount / total) * 100) : 0} %`).join(', ')}>
          {items.map((i) => (
            <span key={i.id} style={{ width: `${total ? (i.amount / total) * 100 : 0}%`, background: i.hex }} />
          ))}
        </div>
      </div>

      {/* Una tarjeta por color */}
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-label="Colores de la mezcla">
        {items.map((i, k) => (
          <li key={i.id} className="card flex flex-col gap-3 p-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-semibold">Color {k + 1}</h3>
              {items.length > 2 && (
                <button type="button" className="btn-icon size-9 min-h-9" aria-label={`Quitar color ${k + 1}`} onClick={() => setItems((l) => l.filter((x) => x.id !== i.id))}>
                  <IconTrash width={16} height={16} />
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <ColorPicker value={i.hex} onChange={(hex) => set(i.id, { hex })} palette={palette} label="Elegir" />
              <HexInput label={`Hex del color ${k + 1} de la mezcla`} value={i.hex} onChange={(hex) => set(i.id, { hex })} className="w-32" />
            </div>
            <label className="flex flex-col gap-1 text-sm font-semibold">
              <span className="flex justify-between">
                Cantidad <span className="mono">{i.amount} %</span>
              </span>
              <input type="range" min={0} max={100} value={i.amount} onChange={(e) => set(i.id, { amount: Number(e.target.value) })} aria-valuetext={`${i.amount} %`} />
            </label>
          </li>
        ))}
      </ul>
      <button type="button" className="btn self-start" onClick={() => setItems((l) => [...l, { id: newId(), hex: palette[l.length % Math.max(palette.length, 1)] ?? '#FFFFFF', amount: 50 }])}>
        Agregar color
      </button>

      {items.length === 2 && (
        <section aria-labelledby={`${id}-pasos`} className="flex flex-col gap-2">
          <h2 id={`${id}-pasos`} className="sec-title">Pasos intermedios</h2>
          <p className="text-sm text-muted">De {items[0].hex} a {items[1].hex} en modo {MIX_MODES.find((m) => m.id === mode)!.nombre}. Toca uno para copiarlo.</p>
          <SwatchRow hexes={[items[0].hex.toUpperCase(), ...mixSteps(items[0].hex, items[1].hex, mode, 7), items[1].hex.toUpperCase()]} label="Pasos intermedios" />
        </section>
      )}
    </div>
  );
}
