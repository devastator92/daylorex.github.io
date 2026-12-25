import { useSyncExternalStore } from 'react';

// GitHub Pages no redirige rutas internas: todo va después del "#".
export const SECTIONS = [
  { id: 'paleta', path: '', label: 'Paleta' },
  { id: 'guardadas', path: 'guardadas', label: 'Guardadas' },
  { id: 'generar', path: 'generar', label: 'Generar' },
  { id: 'importar', path: 'importar', label: 'Importar' },
  { id: 'imagen', path: 'desde-imagen', label: 'Desde imagen' },
  { id: 'mezclador', path: 'mezclador', label: 'Mezclador' },
  { id: 'rampas', path: 'rampas', label: 'Rampas' },
  { id: 'comparar', path: 'comparar', label: 'Comparar' },
  { id: 'degradados', path: 'degradados', label: 'Degradados' },
  { id: 'mallas', path: 'mallas', label: 'Gradientes de malla' },
  { id: 'fondos', path: 'fondos', label: 'Fondos de paleta' },
  { id: 'contrastes', path: 'contrastes', label: 'Contrastes' },
] as const;
export type SectionId = (typeof SECTIONS)[number]['id'];

const EXTRA = { privacidad: 'Privacidad', creditos: 'Créditos y licencias' } as const;
export type Route =
  | { name: SectionId }
  | { name: keyof typeof EXTRA }
  | { name: 'compartida'; data: string }
  | { name: 'no-encontrada' };

export function parseHash(hash: string): Route {
  const path = hash.replace(/^#\/?/, '').split('?')[0];
  if (path.startsWith('p/')) return { name: 'compartida', data: path.slice(2) };
  const s = SECTIONS.find((x) => x.path === path);
  if (s) return { name: s.id };
  if (path in EXTRA) return { name: path as keyof typeof EXTRA };
  return { name: 'no-encontrada' };
}

export const href = (id: SectionId | keyof typeof EXTRA) => {
  const s = SECTIONS.find((x) => x.id === id);
  return '#/' + (s ? s.path : id);
};

export function routeLabel(r: Route): string {
  if (r.name === 'compartida') return 'Paleta compartida';
  if (r.name === 'no-encontrada') return 'Página no encontrada';
  if (r.name in EXTRA) return EXTRA[r.name as keyof typeof EXTRA];
  return SECTIONS.find((s) => s.id === r.name)!.label;
}

const subscribe = (fn: () => void) => {
  window.addEventListener('hashchange', fn);
  return () => window.removeEventListener('hashchange', fn);
};
export const useRoute = () => parseHash(useSyncExternalStore(subscribe, () => location.hash));

let pendingAnchor: string | null = null;
/** Ancla pendiente tras un cambio de sección (la consume el layout en vez de subir al inicio). */
export function takeAnchor() {
  const a = pendingAnchor;
  pendingAnchor = null;
  return a;
}
export function scrollToAnchor(anchor: string) {
  requestAnimationFrame(() => {
    const el = document.getElementById(anchor);
    el?.scrollIntoView({ block: 'start' });
    el?.querySelector<HTMLElement>('h2')?.setAttribute('tabindex', '-1');
    el?.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
  });
}

/** Navega dentro del sitio; si se indica, desplaza hasta un elemento con ese id. */
export function go(id: SectionId | keyof typeof EXTRA, anchor?: string) {
  const target = href(id);
  const same = location.hash === target || (target === '#/' && location.hash === '');
  if (same) {
    if (anchor) scrollToAnchor(anchor);
    return;
  }
  pendingAnchor = anchor ?? null;
  location.hash = target;
}
