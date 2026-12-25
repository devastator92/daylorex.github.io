import { useCallback, useId, useRef, useState } from 'react';
import { hexToRgb, rgbToHsv } from '../lib/color/convert';
import { useDismiss } from '../lib/useDismiss';
import { ColorRose, hsvHex, type HSV } from './ColorRose';
import { contrastRatio } from '../lib/color/contrast';
import { addColors, isBlank, moveColor, parseHexList, randomHex, removeColor, sortColors, updateColor, type ColorEntry } from '../lib/palette/model';
import { deleteFlow, duplicateFlow, newPaletteFlow, renameFlow, savePaletteFlow } from '../state/actions';
import { store, useActive, useApp } from '../state/store';
import { HexInput } from './HexInput';
import { IconDice, IconLeft, IconLock, IconRedo, IconRight, IconTrash, IconUndo, IconUnlock } from './icons';
import { copy } from './Toast';

/** Texto legible (negro o blanco) sobre una muestra. */
export const inkOn = (hex: string) => (contrastRatio('#000000', hex) >= contrastRatio('#FFFFFF', hex) ? '#000000' : '#FFFFFF');

export function PaletteSelect({ className = '' }: { className?: string }) {
  const { palettes, draft, activeId } = useApp((s) => s);
  const id = useId();
  return (
    <span className={`flex items-center gap-2 ${className}`}>
      <label htmlFor={id} className="text-sm font-semibold whitespace-nowrap">Paleta</label>
      <select id={id} className="field max-w-full min-w-0 flex-1" value={activeId ?? ''} onChange={(e) => store.setActive(e.target.value)}>
        {draft && <option value={draft.id}>{draft.name ? `${draft.name} (sin guardar)` : 'Sin guardar'}</option>}
        {palettes.map((p) => (
          <option key={p.id} value={p.id}>{p.name}</option>
        ))}
      </select>
    </span>
  );
}

export function UndoRedo() {
  const canUndo = useApp((s) => s.canUndo);
  const canRedo = useApp((s) => s.canRedo);
  return (
    <span className="flex gap-1">
      <button type="button" className="btn" disabled={!canUndo} onClick={() => store.undo()} aria-keyshortcuts="Control+Z">
        <IconUndo width={16} height={16} /> Deshacer
      </button>
      <button type="button" className="btn" disabled={!canRedo} onClick={() => store.redo()} aria-keyshortcuts="Control+Y">
        <IconRedo width={16} height={16} /> Rehacer
      </button>
    </span>
  );
}

/** Franja compacta fuera de Paleta: selector, muestras con el color seleccionado, Deshacer y Rehacer. */
export function PaletteStrip() {
  const p = useActive();
  const selectedId = useApp((s) => s.selectedId);
  if (!p) return null;
  return (
    <section aria-label="Paleta activa" className="card flex flex-wrap items-center gap-3 p-3">
      <PaletteSelect className="min-w-56 flex-1" />
      {!p.saved && <span className="rounded-md border border-line-strong px-2 py-0.5 text-xs font-bold">Sin guardar</span>}
      {p.colors.length > 0 && (
        <ul className="flex max-w-full flex-wrap gap-1" aria-label="Colores">
          {p.colors.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                aria-label={`Seleccionar ${c.hex}`}
                aria-pressed={c.id === selectedId}
                onClick={() => store.select(c.id)}
                className="block size-8 rounded-md border border-line aria-pressed:outline-2 aria-pressed:outline-offset-2 aria-pressed:outline-text"
                style={{ background: c.hex }}
              />
            </li>
          ))}
        </ul>
      )}
      <UndoRedo />
    </section>
  );
}

/** Encabezado de la sección Paleta: nombre, estado y acciones. */
export function PaletteHeader() {
  const p = useActive();
  if (!p) return null;
  return (
    <section aria-label="Paleta" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <h1 tabIndex={-1} className="text-2xl font-extrabold tracking-tight">
          {p.name || 'Paleta nueva'}
        </h1>
        {!p.saved && <span className="rounded-md border border-line-strong px-2 py-0.5 text-xs font-bold">Sin guardar</span>}
        <span className="text-sm text-muted">{p.colors.length === 1 ? '1 color' : `${p.colors.length} colores`}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <PaletteSelect className="min-w-56 flex-1 sm:flex-none" />
        <button type="button" className="btn" onClick={newPaletteFlow}>Nueva</button>
        {!p.saved ? (
          <button type="button" className="btn-primary" onClick={savePaletteFlow} disabled={isBlank(p)}>Guardar paleta</button>
        ) : (
          <>
            <button type="button" className="btn" onClick={() => renameFlow(p.id, p.name)}>Renombrar</button>
            <button type="button" className="btn" onClick={() => duplicateFlow(p.id).then((d) => d && store.setActive(d.id))}>Duplicar</button>
            <button type="button" className="btn-danger" onClick={() => deleteFlow(p.id, p.name)}>Eliminar</button>
          </>
        )}
        <UndoRedo />
      </div>
    </section>
  );
}

export function AddColors() {
  const p = useActive();
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [random, setRandom] = useState<string | null>(null);
  const [roseOpen, setRoseOpen] = useState(false);
  const [rose, setRose] = useState<HSV>({ h: 0, s: 1, v: 1 });
  const wrap = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const skipOpen = useRef(false); // al volver el foco tras "Cerrar rueda", no reabrir
  const id = useId();
  const closeRose = useCallback(() => setRoseOpen(false), []);
  useDismiss(roseOpen, wrap, closeRose);
  if (!p) return null;

  const add = () => {
    const hexes = parseHexList(text);
    if (!hexes.length) {
      setError('No encontré colores hex. Escribe, por ejemplo, #1E4FFF o varios separados por espacios.');
      return;
    }
    const before = store.active()!.colors.length;
    store.edit((s) => ({ ...s, colors: addColors(s.colors, hexes) }));
    const added = store.active()!.colors[before + hexes.length - 1];
    if (added) store.select(added.id);
    setText('');
    setError('');
  };

  // Al escribir un hex, el puntero de la rosa se mueve a ese color (se conserva el tono en grises).
  const onType = (v: string) => {
    setText(v);
    setError('');
    const last = parseHexList(v).at(-1);
    if (last) {
      const next = rgbToHsv(hexToRgb(last));
      setRose((cur) => ({ ...next, h: next.s === 0 || next.v === 0 ? cur.h : next.h }));
    }
  };

  return (
    <div ref={wrap} className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-semibold">Agregar colores</label>
      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-0 flex-1 basis-64">
          <input
            ref={input}
            id={id}
            className="field mono w-full"
            placeholder="#1E4FFF, #FF2D2D…"
            value={text}
            autoComplete="off"
            spellCheck={false}
            aria-invalid={!!error}
            aria-describedby={error ? `${id}-e` : `${id}-h`}
            role="combobox"
            aria-haspopup="dialog"
            aria-autocomplete="none"
            aria-expanded={roseOpen}
            aria-controls={`${id}-rosa`}
            onFocus={() => {
              if (skipOpen.current) skipOpen.current = false;
              else setRoseOpen(true);
            }}
            onPointerDown={() => setRoseOpen(true)}
            onChange={(e) => onType(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && add()}
          />
        </div>
        <button type="button" className="btn-primary" onClick={add}>Agregar</button>
        <button
          type="button"
          className="btn"
          onClick={() => {
            const h = randomHex();
            setRandom(h);
            setText(h);
            setError('');
          }}
        >
          <IconDice width={16} height={16} /> Color aleatorio
        </button>
        {random && (
          <button type="button" className="btn gap-2 px-2" onClick={() => copy(random)} aria-label={`Copiar ${random}`}>
            <span data-muestra className="size-6 rounded border border-line" style={{ background: random }} />
            <span className="mono">{random}</span>
          </button>
        )}
      </div>
      {roseOpen && (
        <ColorRose
          id={`${id}-rosa`}
          value={rose}
          onChange={(c) => {
            setRose(c);
            setText(hsvHex(c));
            setError('');
          }}
          onClose={() => {
            setRoseOpen(false);
            skipOpen.current = true;
            input.current?.focus({ preventScroll: true });
          }}
        />
      )}
      {error ? (
        <p id={`${id}-e`} className="text-sm text-danger">{error}</p>
      ) : (
        <p id={`${id}-h`} className="text-sm text-muted">Pega uno o varios hex, con o sin #, o elige en la rueda.</p>
      )}
    </div>
  );
}

export function SortBar() {
  const sort = (by: 'tono' | 'brillo' | 'invertir') => store.edit((s) => ({ ...s, colors: sortColors(s.colors, by) }));
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Ordenar colores">
      <span className="text-sm font-semibold">Ordenar</span>
      <button type="button" className="btn" onClick={() => sort('tono')}>Por tono</button>
      <button type="button" className="btn" onClick={() => sort('brillo')}>Por brillo</button>
      <button type="button" className="btn" onClick={() => sort('invertir')}>Invertir</button>
    </div>
  );
}

export function SwatchGrid() {
  const p = useActive();
  const selectedId = useApp((s) => s.selectedId);
  if (!p || !p.colors.length) return null;
  const set = (c: ColorEntry, patch: Partial<ColorEntry>) => store.edit((s) => ({ ...s, colors: updateColor(s.colors, c.id, patch) }));
  const move = (c: ColorEntry, to: number) => store.edit((s) => ({ ...s, colors: moveColor(s.colors, c.id, to) }));

  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-3" aria-label="Colores de la paleta">
      {p.colors.map((c, i) => {
        const selected = c.id === selectedId;
        return (
          <li key={c.id} className={`card overflow-hidden ${selected ? 'outline-2 outline-offset-2 outline-text' : ''}`}>
            <button
              type="button"
              className="flex h-24 w-full items-end p-2 text-left shadow-[inset_0_0_0_1px_var(--line)]"
              style={{ background: c.hex, color: inkOn(c.hex) }}
              aria-pressed={selected}
              aria-label={`Color ${i + 1}, ${c.hex}${c.locked ? ', bloqueado' : ''}. Seleccionar`}
              onClick={() => store.select(c.id)}
            >
              {c.locked && <IconLock width={16} height={16} />}
            </button>
            <div className="flex flex-col gap-2 p-2">
              <HexInput label={`Hex del color ${i + 1}`} value={c.hex} onChange={(hex) => set(c, { hex })} className="w-full" />
              <div className="flex justify-between">
                <button type="button" className="btn-icon size-9 min-h-9" aria-pressed={c.locked} aria-label={c.locked ? `Desbloquear ${c.hex}` : `Bloquear ${c.hex}`} onClick={() => set(c, { locked: !c.locked })}>
                  {c.locked ? <IconLock width={16} height={16} /> : <IconUnlock width={16} height={16} />}
                </button>
                <button type="button" className="btn-icon size-9 min-h-9" disabled={i === 0} aria-label={`Mover ${c.hex} a la izquierda`} onClick={() => move(c, i - 1)}>
                  <IconLeft width={16} height={16} />
                </button>
                <button type="button" className="btn-icon size-9 min-h-9" disabled={i === p.colors.length - 1} aria-label={`Mover ${c.hex} a la derecha`} onClick={() => move(c, i + 1)}>
                  <IconRight width={16} height={16} />
                </button>
                <button type="button" className="btn-icon size-9 min-h-9" aria-label={`Quitar ${c.hex}`} onClick={() => store.edit((s) => ({ ...s, colors: removeColor(s.colors, c.id) }))}>
                  <IconTrash width={16} height={16} />
                </button>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
