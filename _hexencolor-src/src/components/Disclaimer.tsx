import { isBlank } from '../lib/palette/model';
import { go } from '../lib/router';
import { useActive } from '../state/store';
import { IconDownload } from './icons';

/** Aviso destacado bajo el encabezado, antes de los controles, en Paleta y en Guardadas. */
export function Disclaimer() {
  const active = useActive();
  return (
    <aside aria-label="Aviso sobre el guardado" className="flex flex-wrap items-center gap-3 rounded-2xl border-2 border-text bg-surface px-4 py-3">
      <p className="min-w-60 flex-1 text-sm">
        <strong>Aviso:</strong> guarda y exporta tu paleta para no perderla. Se guarda solo en este navegador: si borras sus datos, usas modo incógnito o cambias de equipo, se pierde.
      </p>
      {!isBlank(active) && (
        <button type="button" className="btn" onClick={() => go('paleta', 'descargar')}>
          <IconDownload width={16} height={16} />
          Exportar paleta
        </button>
      )}
    </aside>
  );
}

export function StorageWarning() {
  return (
    <div role="alert" className="rounded-2xl border-2 border-danger bg-surface px-4 py-3 text-sm">
      <strong>Tu navegador no permite guardar datos.</strong> Puedes seguir trabajando, pero lo que hagas se perderá al cerrar la pestaña. Exporta tus paletas antes de salir.
    </div>
  );
}
