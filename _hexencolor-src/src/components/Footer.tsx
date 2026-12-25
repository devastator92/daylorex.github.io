import { href } from '../lib/router';

export function Footer() {
  return (
    <footer className="mt-16 border-t border-line">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm text-muted">
        <p>Página creada por DAYLOREX Engineering, 2026</p>
        <nav aria-label="Información legal" className="flex gap-4">
          <a className="underline underline-offset-4 hover:text-text" href={href('privacidad')}>Privacidad</a>
          <a className="underline underline-offset-4 hover:text-text" href={href('creditos')}>Créditos y licencias</a>
        </nav>
      </div>
    </footer>
  );
}
