import { ask } from './Dialogs';

/** Botón "?" que explica qué mide WCAG 2, qué son AA y AAA y qué cuenta como texto grande. */
export function WcagHelp() {
  return (
    <button
      type="button"
      className="ml-1 inline-flex size-6 items-center justify-center rounded-full border border-line-strong align-middle text-xs font-bold hover:bg-surface-2"
      aria-label="¿Qué es WCAG 2?"
      onClick={() =>
        void ask({
          title: 'Qué mide WCAG 2',
          message: (
            <div className="flex flex-col gap-2 text-sm">
              <p>
                WCAG 2 son las pautas de accesibilidad web. Su relación de contraste compara la luminancia relativa del texto y la del fondo: va de 1:1 (iguales) a 21:1 (negro sobre blanco). No considera el tono ni el tamaño de la pantalla.
              </p>
              <p>
                <strong>AA</strong> es el nivel mínimo recomendado: 4.5:1 para texto normal y 3:1 para texto grande. <strong>AAA</strong> es el nivel reforzado: 7:1 y 4.5:1.
              </p>
              <p>
                <strong>Texto grande</strong> es el de 24 px (18 pt) o más, o de 18,66 px (14 pt) o más en negrita.
              </p>
              <p>
                <strong>Íconos y bordes</strong> que sirven para entender o usar la interfaz necesitan 3:1 contra lo que tienen al lado.
              </p>
            </div>
          ),
          buttons: [{ label: 'Entendido', value: 'ok', variant: 'primary' }],
        })
      }
    >
      ?
    </button>
  );
}
