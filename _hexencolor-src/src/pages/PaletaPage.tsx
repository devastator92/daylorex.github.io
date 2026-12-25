import { AddColors, PaletteHeader, SortBar, SwatchGrid } from '../components/PaletteControls';
import { ColorDataSection } from '../components/paleta/ColorDataSection';
import { ColorInfo } from '../components/paleta/ColorInfo';
import { Harmonies } from '../components/paleta/Harmonies';
import { InUse } from '../components/paleta/InUse';
import { Matices } from '../components/paleta/Matices';
import { Perception } from '../components/paleta/Perception';
import { Theory } from '../components/paleta/Theory';
import { Section } from '../components/paleta/common';
import { isBlank } from '../lib/palette/model';
import { useActive, useApp } from '../state/store';

export function PaletaPage() {
  const p = useActive();
  const preview = useApp((s) => s.previewHex);
  const hasColors = !!p && p.colors.length > 0;
  return (
    <div className="flex flex-col gap-6">
      <PaletteHeader />
      <AddColors />
      {p && p.colors.length > 1 && <SortBar />}
      <SwatchGrid />
      {isBlank(p) && !preview && <p className="text-muted">Esta paleta está en blanco. Agrega colores para ver su análisis.</p>}
      {/* En blanco se ocultan las secciones que necesitan colores (salvo un color en vista previa). */}
      {(hasColors || preview) && (
        <>
          <ColorInfo />
          <ColorDataSection />
          <Harmonies />
          <Matices />
          <Perception />
        </>
      )}
      {hasColors && (
        <>
          <Theory />
          <InUse />
          <Section id="descargar" title="Descargar y exportar">
            <p className="text-sm text-muted">Las descargas por paleta llegan en la etapa 8. Mientras tanto, puedes respaldar todas tus paletas desde Guardadas.</p>
          </Section>
        </>
      )}
    </div>
  );
}
