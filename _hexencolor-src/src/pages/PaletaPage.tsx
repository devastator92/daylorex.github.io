import { AddColors, PaletteHeader, SortBar, SwatchGrid } from '../components/PaletteControls';
import { isBlank } from '../lib/palette/model';
import { useActive } from '../state/store';

export function PaletaPage() {
  const p = useActive();
  const blank = isBlank(p);
  return (
    <div className="flex flex-col gap-6">
      <PaletteHeader />
      <AddColors />
      {p && p.colors.length > 1 && <SortBar />}
      <SwatchGrid />
      {blank && <p className="text-muted">Esta paleta está en blanco. Agrega colores para ver su análisis.</p>}
      {/* En blanco se ocultan las secciones que necesitan colores. */}
      {!blank && p!.colors.length > 0 && (
        <section id="descargar" aria-labelledby="descargar-t" className="card scroll-mt-40 p-4">
          <h2 id="descargar-t" className="sec-title">Descargar y exportar</h2>
          <p className="mt-2 text-sm text-muted">Las descargas por paleta llegan en la etapa 8. Mientras tanto, puedes respaldar todas tus paletas desde Guardadas.</p>
        </section>
      )}
    </div>
  );
}
