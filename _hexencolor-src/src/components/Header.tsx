import { useEffect, useId, useRef, useState } from 'react';
import { SECTIONS, href, routeLabel, type Route } from '../lib/router';
import { useTheme, type ThemeChoice } from '../lib/theme';
import { IconClose, IconMenu, IconMonitor, IconMoon, IconSun } from './icons';

const BASE = import.meta.env.BASE_URL;

function Logo({ className = '' }: { className?: string }) {
  // En oscuro, el original con brillo; en claro, la versión negra sin brillo hecha del mismo archivo.
  return (
    <>
      <img src={`${BASE}logo-claro.png`} alt="DAYLOREX" width={400} height={179} className={`w-auto dark:hidden ${className}`} />
      <img src={`${BASE}logo-oscuro.png`} alt="DAYLOREX" width={400} height={179} className={`hidden w-auto dark:block ${className}`} />
    </>
  );
}
function Triangle() {
  return (
    <>
      <img src={`${BASE}favicon-claro.png`} alt="DAYLOREX" width={28} height={28} className="dark:hidden" />
      <img src={`${BASE}favicon-oscuro.png`} alt="DAYLOREX" width={28} height={28} className="hidden dark:block" />
    </>
  );
}

const THEMES: { id: ThemeChoice; label: string; Icon: typeof IconSun }[] = [
  { id: 'sistema', label: 'Sistema', Icon: IconMonitor },
  { id: 'claro', label: 'Claro', Icon: IconSun },
  { id: 'oscuro', label: 'Oscuro', Icon: IconMoon },
];

function ThemeToggle({ choice, setChoice }: { choice: ThemeChoice; setChoice: (c: ThemeChoice) => void }) {
  const name = useId();
  return (
    <fieldset className="flex rounded-lg border border-line-strong p-0.5">
      <legend className="sr-only">Tema</legend>
      {THEMES.map(({ id, label, Icon }) => (
        <label
          key={id}
          className="flex min-h-9 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-sm font-semibold has-checked:bg-text has-checked:text-bg has-focus-visible:outline-2 has-focus-visible:outline-text"
        >
          <input type="radio" name={name} value={id} checked={choice === id} onChange={() => setChoice(id)} className="sr-only" />
          <Icon width={16} height={16} />
          {label}
        </label>
      ))}
    </fieldset>
  );
}

export function Header({ route }: { route: Route }) {
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useTheme();
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const current = route.name;

  useEffect(() => setOpen(false), [current]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg">
      {/* Computador y tablet: todas las secciones, en dos filas si hace falta. */}
      <div className="mx-auto hidden max-w-7xl px-4 nav:block">
        <div className="flex items-center justify-between gap-4 pt-3 pb-2">
          <a href="#/" className="flex items-center gap-3 rounded-md">
            <Logo className="h-12" />
            <span className="text-xl font-extrabold tracking-tight">HexenColor</span>
          </a>
          <ThemeToggle choice={choice} setChoice={setChoice} />
        </div>
        <nav aria-label="Secciones">
          <ul className="flex flex-wrap gap-x-5 gap-y-0.5 pb-2">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <a
                  href={href(s.id)}
                  aria-current={current === s.id ? 'page' : undefined}
                  className="inline-block py-1.5 text-sm font-semibold text-muted decoration-2 underline-offset-[6px] hover:text-text aria-[current=page]:text-text aria-[current=page]:underline"
                >
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      {/* Celular: barra con ícono, nombre de la sección y triángulo del logo. */}
      <div ref={wrap} className="nav:hidden">
        <div className="flex h-14 items-center gap-2 px-2">
          <button
            ref={button}
            type="button"
            className="btn-icon border-transparent bg-transparent"
            aria-expanded={open}
            aria-controls="menu-movil"
            aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <IconClose /> : <IconMenu />}
          </button>
          <span className="flex-1 truncate font-bold">{routeLabel(route)}</span>
          <a href="#/" className="rounded-md p-1" aria-label="HexenColor, ir a Paleta">
            <Triangle />
          </a>
        </div>
        {open && (
          <div id="menu-movil" className="max-h-[calc(100dvh-3.5rem)] overflow-y-auto border-t border-line bg-bg pb-3">
            <nav aria-label="Secciones">
              <ul>
                {SECTIONS.map((s) => (
                  <li key={s.id}>
                    <a
                      href={href(s.id)}
                      onClick={() => setOpen(false)}
                      aria-current={current === s.id ? 'page' : undefined}
                      className="block border-l-4 border-transparent px-4 py-3 text-base aria-[current=page]:border-text aria-[current=page]:font-extrabold"
                    >
                      {s.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="px-4 pt-3">
              <ThemeToggle choice={choice} setChoice={setChoice} />
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
