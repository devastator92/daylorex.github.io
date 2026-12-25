import { useEffect, useRef, useState } from 'react';
import { store } from '../state/store';

/** Estado que se guarda solo en IndexedDB (degradado o malla en curso). `valid` descarta datos dañados. */
export function useStoredDoc<T extends { id: string }>(name: 'degradados' | 'mallas', initial: () => T, valid: (v: T) => boolean) {
  const [doc, setDoc] = useState<T>(initial);
  const loaded = useRef(false);
  useEffect(() => {
    let alive = true;
    void store.loadDoc<T>(name).then((d) => {
      if (alive && d && valid(d)) setDoc(d);
      loaded.current = true;
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name]);
  useEffect(() => {
    if (!loaded.current) return;
    const t = setTimeout(() => store.saveDoc(name, doc), 300);
    return () => clearTimeout(t);
  }, [name, doc]);
  return [doc, setDoc] as const;
}
