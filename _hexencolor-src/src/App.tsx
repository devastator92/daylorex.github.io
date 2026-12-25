import { lazy, Suspense, useEffect, useRef } from 'react';
import { DialogHost } from './components/Dialogs';
import { Disclaimer, StorageWarning } from './components/Disclaimer';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { PaletteStrip } from './components/PaletteControls';
import { ToastHost } from './components/Toast';
import { href, routeLabel, scrollToAnchor, takeAnchor, useRoute, type Route } from './lib/router';
import { CompararPage } from './pages/CompararPage';
import { CompartidaPage } from './pages/CompartidaPage';
import { ContrastesPage } from './pages/ContrastesPage';
import { DegradadosPage } from './pages/DegradadosPage';
import { DesdeImagenPage } from './pages/DesdeImagenPage';
import { FondosPage } from './pages/FondosPage';
import { MallasPage } from './pages/MallasPage';
import { ImportarPage } from './pages/ImportarPage';
import { MezcladorPage } from './pages/MezcladorPage';
import { RampasPage } from './pages/RampasPage';
import { GenerarPage } from './pages/GenerarPage';
import { GuardadasPage } from './pages/GuardadasPage';
import { PaletaPage } from './pages/PaletaPage';
import { PrivacidadPage } from './pages/InfoPages';
import { store, useApp } from './state/store';

// Los textos de licencia solo se cargan si alguien abre Créditos.
const CreditosPage = lazy(() => import('./pages/CreditosPage').then((m) => ({ default: m.CreditosPage })));

function Page({ route }: { route: Route }) {
  switch (route.name) {
    case 'paleta':
      return <PaletaPage />;
    case 'guardadas':
      return <GuardadasPage />;
    case 'generar':
      return <GenerarPage />;
    case 'importar':
      return <ImportarPage />;
    case 'imagen':
      return <DesdeImagenPage />;
    case 'degradados':
      return <DegradadosPage />;
    case 'mallas':
      return <MallasPage />;
    case 'fondos':
      return <FondosPage />;
    case 'contrastes':
      return <ContrastesPage />;
    case 'mezclador':
      return <MezcladorPage />;
    case 'rampas':
      return <RampasPage />;
    case 'comparar':
      return <CompararPage />;
    case 'privacidad':
      return <PrivacidadPage />;
    case 'creditos':
      return <CreditosPage />;
    case 'compartida':
      return <CompartidaPage data={route.data} />;
    case 'no-encontrada':
      return (
        <div className="flex flex-col gap-4">
          <h1 tabIndex={-1} className="text-2xl font-extrabold">Página no encontrada</h1>
          <p>
            Esta dirección no corresponde a ninguna sección. <a className="underline" href={href('paleta')}>Volver a Paleta</a>.
          </p>
        </div>
      );
  }
}

const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName));

export function App() {
  const route = useRoute();
  const ready = useApp((s) => s.ready);
  const persistent = useApp((s) => s.persistent);
  const main = useRef<HTMLElement>(null);
  const first = useRef(true);

  useEffect(() => {
    document.title = `${routeLabel(route)} · HexenColor`;
    if (first.current) {
      first.current = false;
      return;
    }
    const anchor = takeAnchor();
    if (anchor) return scrollToAnchor(anchor);
    // Al cambiar de sección: arriba y foco en el título, para teclado y lectores de pantalla.
    window.scrollTo(0, 0);
    requestAnimationFrame(() => main.current?.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true }));
  }, [route.name]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || isTyping(e.target)) return;
      const k = e.key.toLowerCase();
      if (k === 'z' && !e.shiftKey) store.undo();
      else if (k === 'y' || (k === 'z' && e.shiftKey)) store.redo();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const isSection = !['privacidad', 'creditos', 'no-encontrada', 'compartida'].includes(route.name);

  return (
    <>
      <button
        type="button"
        className="sr-only-focusable fixed top-2 left-2 z-50 btn-primary"
        onClick={() => main.current?.querySelector<HTMLElement>('h1')?.focus()}
      >
        Saltar al contenido
      </button>
      <Header route={route} />
      <main ref={main} className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6">
        {!persistent && <StorageWarning />}
        {!ready ? (
          <p aria-live="polite">Cargando tus paletas…</p>
        ) : (
          <>
            {(route.name === 'paleta' || route.name === 'guardadas') && <Disclaimer />}
            {isSection && route.name !== 'paleta' && <PaletteStrip />}
            <Suspense fallback={<p>Cargando…</p>}>
              <Page route={route} />
            </Suspense>
          </>
        )}
      </main>
      <Footer />
      <DialogHost />
      <ToastHost />
    </>
  );
}
