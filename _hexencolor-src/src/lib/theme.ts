import { useEffect, useState } from 'react';

export type ThemeChoice = 'sistema' | 'claro' | 'oscuro';
const KEY = 'hexencolor:tema';
const mq = () => window.matchMedia('(prefers-color-scheme: dark)');

export function readChoice(): ThemeChoice {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'claro' || v === 'oscuro' ? v : 'sistema';
  } catch {
    return 'sistema';
  }
}

function apply(choice: ThemeChoice) {
  const dark = choice === 'oscuro' || (choice === 'sistema' && mq().matches);
  document.documentElement.setAttribute('data-theme', dark ? 'oscuro' : 'claro');
}

export function useTheme() {
  const [choice, setChoice] = useState<ThemeChoice>(readChoice);
  useEffect(() => {
    apply(choice);
    try {
      if (choice === 'sistema') localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, choice);
    } catch {
      /* sin localStorage: el tema dura lo que dure la pestaña */
    }
    if (choice !== 'sistema') return;
    const m = mq();
    const on = () => apply('sistema');
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, [choice]);
  return [choice, setChoice] as const;
}
