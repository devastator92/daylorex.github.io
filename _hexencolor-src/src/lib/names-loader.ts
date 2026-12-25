import { useEffect, useState } from 'react';
import { familyEs, indexNames, nearestName, type NameIndex } from './color/names';

let index: NameIndex | null = null;
let loading: Promise<NameIndex> | null = null;

/** Carga la lista de nombres aparte, sin frenar la primera carga. */
export function loadNames(): Promise<NameIndex> {
  if (index) return Promise.resolve(index);
  loading ??= import('color-name-list').then(({ colornames }) => (index = indexNames(colornames)));
  return loading;
}

export type ColorName = { name: string; exact: boolean; family: string } | null;

export function nameOf(hex: string): ColorName {
  if (!index) return null;
  const m = nearestName(hex, index);
  return m ? { name: m.name, exact: m.exact, family: familyEs(hex) } : null;
}

/** Nombre más cercano (en inglés) y familia en español. null mientras carga la lista. */
export function useColorName(hex: string | null): ColorName {
  const [ready, setReady] = useState(!!index);
  useEffect(() => {
    if (!ready) void loadNames().then(() => setReady(true));
  }, [ready]);
  return ready && hex ? nameOf(hex) : null;
}
