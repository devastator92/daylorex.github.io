import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { promptText } from '../components/Dialogs';
import { FileDrop } from '../components/FileDrop';
import { inkOn } from '../components/PaletteControls';
import { copy, toast } from '../components/Toast';
import { rgbToHex } from '../lib/color/convert';
import { extractColors, histogram } from '../lib/image/extract';
import { useColorName } from '../lib/names-loader';
import { addColors, entry } from '../lib/palette/model';
import { go } from '../lib/router';
import { store } from '../state/store';

/** Más allá de esto la imagen se reduce por vecino más cercano: los píxeles siguen siendo colores reales. */
const MAX_PIXELS = 16_000_000;

type Img = { w: number; h: number; data: Uint8ClampedArray; name: string };

async function decode(file: File): Promise<Img> {
  const bmp = await createImageBitmap(file, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  const scale = Math.min(1, Math.sqrt(MAX_PIXELS / (bmp.width * bmp.height)));
  const w = Math.max(1, Math.round(bmp.width * scale));
  const h = Math.max(1, Math.round(bmp.height * scale));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  return { w, h, data: ctx.getImageData(0, 0, w, h).data, name: file.name };
}

const addToPalette = (hexes: string[]) => {
  store.edit((s) => ({ ...s, colors: addColors(s.colors, hexes) }));
  toast(hexes.length === 1 ? `${hexes[0]} agregado a la paleta` : `${hexes.length} colores agregados a la paleta`);
};

function ResultRow({ hex, pct }: { hex: string; pct: number }) {
  const name = useColorName(hex);
  return (
    <li className="flex items-center gap-3 rounded-xl border border-line bg-bg p-2">
      <button type="button" data-muestra className="h-12 w-16 shrink-0 rounded-lg border border-line" style={{ background: hex }} onClick={() => copy(hex)} aria-label={`${hex}. Copiar`} />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="mono font-semibold">{hex}</span>
        <span className="truncate text-sm text-muted">{name?.name ?? '…'}</span>
      </div>
      <span className="mono text-sm font-semibold">{(pct * 100).toLocaleString('es-CL', { maximumFractionDigits: pct < 0.01 ? 2 : 1 })}{'\u00a0'}%</span>
      <button type="button" className="btn min-h-9 text-sm" onClick={() => addToPalette([hex])} aria-label={`Agregar ${hex} a la paleta`}>
        Agregar
      </button>
    </li>
  );
}

export function DesdeImagenPage() {
  const [img, setImg] = useState<Img | null>(null);
  const [error, setError] = useState('');
  const [count, setCount] = useState(6);
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const id = useId();
  const pickedName = useColorName(picked);

  const load = async (file: File) => {
    if (!file.type.startsWith('image/')) return setError('Ese archivo no es una imagen.');
    try {
      setError('');
      const next = await decode(file);
      setImg(next);
      setPicked(null);
      setCursor({ x: Math.floor(next.w / 2), y: Math.floor(next.h / 2) });
    } catch {
      setError('No pude abrir esa imagen. Prueba con PNG, JPG, WebP o GIF.');
    }
  };

  // Ctrl+V con una imagen en el portapapeles.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const f = [...(e.clipboardData?.files ?? [])].find((x) => x.type.startsWith('image/'));
      if (f) {
        e.preventDefault();
        void load(f);
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, []);

  useEffect(() => {
    if (!img || !canvas.current) return;
    canvas.current.width = img.w;
    canvas.current.height = img.h;
    canvas.current.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(img.data), img.w, img.h), 0, 0);
  }, [img]);

  const counts = useMemo(() => (img ? histogram(img.data) : null), [img]);
  const colors = useMemo(() => (counts ? extractColors(counts, count) : []), [counts, count]);

  const pixel = (x: number, y: number) => {
    const o = (y * img!.w + x) * 4;
    return rgbToHex({ r: img!.data[o], g: img!.data[o + 1], b: img!.data[o + 2] });
  };
  const pick = (x: number, y: number) => {
    setCursor({ x, y });
    setPicked(pixel(x, y));
  };

  const saveAll = async () => {
    const name = await promptText('Guardar como paleta nueva', 'Nombre de la paleta', img?.name.replace(/\.[^.]+$/, '') ?? '', 'Guardar');
    if (!name) return;
    const p = await store.addSaved(name, colors.map((c) => entry(c.hex)));
    toast(`Guardada «${p.name}» en Guardadas`);
  };

  return (
    <div className="flex flex-col gap-6">
      <h1 tabIndex={-1} className="text-2xl font-extrabold tracking-tight">Desde imagen</h1>
      <p className="text-muted">
        Saca los colores principales de una imagen. Se analiza en tu navegador: no se sube ni se guarda. Cada color que ves existe tal cual en la imagen, sin promedios ni suavizado.
      </p>
      <FileDrop accept="image/*" button="Elegir imagen" onFile={load}>
        o arrástrala aquí, o pégala con Ctrl+V.
      </FileDrop>
      {error && <p role="alert" className="font-semibold text-danger">{error}</p>}

      {img && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <section aria-labelledby={`${id}-img`} className="card flex flex-col gap-3 p-4">
            <h2 id={`${id}-img`} className="sec-title">Cuentagotas</h2>
            <p className="text-sm text-muted">Toca la imagen para tomar el color exacto de ese píxel. Con teclado: enfoca la imagen, muévete con las flechas (Mayús para saltos de 10) y pulsa Enter.</p>
            <div className="relative self-start">
              <canvas
                ref={canvas}
                tabIndex={0}
                role="img"
                aria-label={`Imagen ${img.name}, ${img.w} × ${img.h} píxeles${cursor ? `. Punto ${cursor.x + 1}, ${cursor.y + 1}: ${pixel(cursor.x, cursor.y)}` : ''}`}
                className="block h-auto max-h-[60vh] w-auto max-w-full cursor-crosshair rounded-lg border border-line"
                onClick={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  const x = Math.min(img.w - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * img.w)));
                  const y = Math.min(img.h - 1, Math.max(0, Math.floor(((e.clientY - r.top) / r.height) * img.h)));
                  pick(x, y);
                }}
                onKeyDown={(e) => {
                  if (!cursor) return;
                  const s = e.shiftKey ? 10 : 1;
                  const d = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key];
                  if (d) {
                    e.preventDefault();
                    setCursor({ x: Math.min(img.w - 1, Math.max(0, cursor.x + d[0])), y: Math.min(img.h - 1, Math.max(0, cursor.y + d[1])) });
                  } else if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    pick(cursor.x, cursor.y);
                  }
                }}
              />
              {cursor && (
                <span
                  aria-hidden
                  className="pointer-events-none absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_black]"
                  style={{ left: `${((cursor.x + 0.5) / img.w) * 100}%`, top: `${((cursor.y + 0.5) / img.h) * 100}%` }}
                />
              )}
            </div>
            <div aria-live="polite">
              {picked && (
                <div className="flex flex-wrap items-center gap-3">
                  <span data-muestra className="flex h-12 w-20 items-end rounded-lg border border-line p-1 mono text-xs font-semibold" style={{ background: picked, color: inkOn(picked) }}>
                    {picked.slice(1)}
                  </span>
                  <div className="flex flex-col">
                    <span className="mono font-semibold">Tomado: {picked}</span>
                    <span className="text-sm text-muted">{pickedName?.name ?? '…'}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className="btn" onClick={() => copy(picked)}>Copiar</button>
                    <button type="button" className="btn" onClick={() => addToPalette([picked])}>Agregar a la paleta</button>
                    <button type="button" className="btn" onClick={() => (store.setPreview(picked), go('paleta', 'info'))}>Información del color</button>
                  </div>
                </div>
              )}
            </div>
          </section>

          <section aria-labelledby={`${id}-res`} className="card flex flex-col gap-3 p-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2 id={`${id}-res`} className="sec-title">Colores principales</h2>
              <label className="flex items-center gap-2 text-sm font-semibold">
                Cantidad
                <input type="number" min={1} max={32} className="field w-20 font-normal" value={count} onChange={(e) => setCount(Math.max(1, Math.min(32, Number(e.target.value) || 1)))} />
              </label>
            </div>
            <p className="text-sm text-muted">Agrupados en CIE-Lab. El porcentaje es la parte de la imagen que se parece más a cada color. Los acentos pequeños pero distintos se conservan.</p>
            <ol className="flex flex-col gap-2" aria-label="Colores extraídos">
              {colors.map((c) => (
                <ResultRow key={c.hex} hex={c.hex} pct={c.pct} />
              ))}
            </ol>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn" onClick={() => addToPalette(colors.map((c) => c.hex))}>Agregar todos a la paleta</button>
              <button type="button" className="btn-primary" onClick={saveAll}>Guardar como paleta nueva</button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
