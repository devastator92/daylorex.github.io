import { useEffect, useState } from 'react';

let push: (msg: string) => void = () => {};

/** Mensaje breve anunciado a lectores de pantalla. */
export const toast = (msg: string) => push(msg);

export async function copy(text: string, what = text) {
  try {
    await navigator.clipboard.writeText(text);
    toast(`Copiado: ${what}`);
  } catch {
    toast('No se pudo copiar. Selecciona el texto y cópialo a mano.');
  }
}

export function ToastHost() {
  const [msg, setMsg] = useState<{ text: string; n: number } | null>(null);
  useEffect(() => {
    push = (text) => setMsg((m) => ({ text, n: (m?.n ?? 0) + 1 }));
  }, []);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 2600);
    return () => clearTimeout(t);
  }, [msg]);
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4">
      {msg && (
        <div key={msg.n} className="rounded-xl border border-line-strong bg-text px-4 py-2 text-sm font-semibold text-bg shadow-lg">
          {msg.text}
        </div>
      )}
    </div>
  );
}
