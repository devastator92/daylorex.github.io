import { useMemo } from 'react';
import { promptText } from '../components/Dialogs';
import { InUse } from '../components/paleta/InUse';
import { Theory } from '../components/paleta/Theory';
import { inkOn } from '../components/PaletteControls';
import { copy, toast } from '../components/Toast';
import { useColorName } from '../lib/names-loader';
import { decodeShare } from '../lib/palette/exports';
import { createPalette, entry, type Palette } from '../lib/palette/model';
import { go, href } from '../lib/router';
import { store } from '../state/store';

function Swatch({ hex, name }: { hex: string; name?: string }) {
  const near = useColorName(name ? null : hex);
  return (
    <li className="flex flex-col overflow-hidden rounded-xl border border-line">
      <button type="button" data-muestra className="flex h-24 items-end p-2 text-left" style={{ background: hex, color: inkOn(hex) }} onClick={() => copy(hex)} aria-label={`${hex}. Copiar`}>
        <span className="mono text-sm font-semibold">{hex}</span>
      </button>
      <span className="truncate px-2 py-1.5 text-sm">{name ?? near?.name ?? '…'}</span>
    </li>
  );
}

/** Paleta recibida por enlace: solo lectura, con su análisis y la opción de guardar una copia. */
export function CompartidaPage({ data }: { data: string }) {
  const shared = useMemo(() => decodeShare(data), [data]);
  const palette = useMemo<Palette | null>(
    () => (shared ? { ...createPalette(shared.name), colors: shared.colors.map((c) => entry(c.hex, { name: c.name })), author: shared.author } : null),
    [shared],
  );

  if (!shared || !palette) {
    return (
      <div className="flex flex-col gap-4">
        <h1 tabIndex={-1} className="text-2xl font-extrabold tracking-tight">Enlace no válido</h1>
        <p>
          Este enlace de paleta está incompleto o dañado. Pide a quien te lo envió que lo copie de nuevo. <a className="underline" href={href('paleta')}>Ir a Paleta</a>.
        </p>
      </div>
    );
  }

  const saveCopy = async () => {
    const name = await promptText('Guardar una copia', 'Nombre de la paleta', shared.name, 'Guardar');
    if (!name) return;
    const p = await store.addSaved(name, palette.colors.map((c) => entry(c.hex, { name: c.name })), shared.author);
    store.setActive(p.id);
    toast(`Guardada «${p.name}» en Guardadas`);
    go('paleta');
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <p className="text-sm font-semibold text-muted">Paleta compartida · solo lectura</p>
        <h1 tabIndex={-1} className="text-2xl font-extrabold tracking-tight">{shared.name}</h1>
        {shared.author && <p className="text-sm">Autor: {shared.author}</p>}
      </div>
      <p className="rounded-xl border border-line bg-surface p-3 text-sm">
        Esta paleta llegó en el enlace y todavía no está guardada en tu navegador. Muestra los colores como estaban cuando se creó el enlace.
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary" onClick={saveCopy}>Guardar una copia</button>
      </div>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-3" aria-label="Colores de la paleta compartida">
        {shared.colors.map((c, i) => (
          <Swatch key={i} hex={c.hex} name={c.name} />
        ))}
      </ul>
      <Theory palette={palette} />
      <InUse palette={palette} />
    </div>
  );
}
