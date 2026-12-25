import { inkOn } from '../components/PaletteControls';
import { copy, toast } from '../components/Toast';
import { namedRamps, rampsToCss, rampsToTailwind } from '../lib/color/rampExport';
import { entry } from '../lib/palette/model';
import { store, useActive } from '../state/store';

export function RampasPage() {
  const p = useActive();
  const hexes = [...new Set(p?.colors.map((c) => c.hex) ?? [])];
  const ramps = namedRamps(hexes);

  const save = async (rs: typeof ramps, name: string) => {
    const colors = rs.flatMap((r) => r.steps.map((s) => entry(s.hex, { name: `${r.key}-${s.step}` })));
    const np = await store.addSaved(name, colors);
    toast(`Guardada «${np.name}» en Guardadas`);
  };

  return (
    <div className="flex flex-col gap-6">
      <h1 tabIndex={-1} className="text-2xl font-extrabold tracking-tight">Rampas</h1>
      <p className="text-muted">Diez escalones por color, del 50 al 900, calculados en OKLab de claro a oscuro. El color original queda intacto en su escalón más cercano.</p>
      {!ramps.length ? (
        <p>La paleta activa no tiene colores. Agrega algunos en Paleta.</p>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn" onClick={() => copy(rampsToCss(ramps), 'CSS de todas las rampas')}>Copiar CSS</button>
            <button type="button" className="btn" onClick={() => copy(rampsToTailwind(ramps), 'Tailwind de todas las rampas')}>Copiar Tailwind</button>
            <button type="button" className="btn-primary" onClick={() => save(ramps, `${p!.name || 'Paleta'} · rampas`)}>Guardar como paleta</button>
          </div>
          <ul className="flex flex-col gap-4">
            {ramps.map((r) => (
              <li key={r.hex} className="card flex flex-col gap-3 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-bold">
                    {r.key} <span className="mono text-sm font-normal text-muted">{r.hex}</span>
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className="btn min-h-9 text-sm" onClick={() => copy(rampsToCss([r]), `CSS de ${r.key}`)}>CSS</button>
                    <button type="button" className="btn min-h-9 text-sm" onClick={() => copy(rampsToTailwind([r]), `Tailwind de ${r.key}`)}>Tailwind</button>
                    <button type="button" className="btn min-h-9 text-sm" onClick={() => save([r], `${r.key} · rampa`)}>Guardar como paleta</button>
                  </div>
                </div>
                <ol className="grid grid-cols-5 overflow-hidden rounded-xl border border-line sm:grid-cols-10" aria-label={`Rampa de ${r.hex}`}>
                  {r.steps.map((s) => (
                    <li key={s.step}>
                      <button
                        type="button"
                        data-muestra
                        className="flex h-20 w-full flex-col items-start justify-end p-1.5 text-left"
                        style={{ background: s.hex, color: inkOn(s.hex) }}
                        onClick={() => copy(s.hex)}
                        aria-label={`${s.step}: ${s.hex}${s.original ? ', original' : ''}. Copiar`}
                      >
                        <span className="text-xs font-bold">{s.step}{s.original ? ' ●' : ''}</span>
                        <span className="mono text-[10px]">{s.hex.slice(1)}</span>
                      </button>
                    </li>
                  ))}
                </ol>
              </li>
            ))}
          </ul>
          <p className="text-sm text-muted">● marca el color original.</p>
        </>
      )}
    </div>
  );
}
