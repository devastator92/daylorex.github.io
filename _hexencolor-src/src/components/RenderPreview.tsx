import { useEffect, useRef, useState, type ReactNode } from 'react';
import { download } from '../lib/download';
import { PNG_SIZES, type Paint, type PngSize } from '../lib/render/gradient';
import { toast } from './Toast';

/** Espera las fuentes propias para que el texto del PNG sea igual al de la vista previa. */
export const fontsReady = () => (document.fonts ? Promise.all([document.fonts.load('700 20px "Manrope Variable"'), document.fonts.load('600 20px "JetBrains Mono Variable"')]).then(() => undefined) : Promise.resolve());

export async function downloadPng(paint: Paint, size: PngSize, fileName: string) {
  await fontsReady();
  const c = document.createElement('canvas');
  c.width = size.w;
  c.height = size.h;
  paint(c.getContext('2d')!, size.w, size.h);
  const blob = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/png'));
  if (!blob) return toast('No se pudo crear el PNG en este navegador.');
  download(`${fileName}-${size.w}x${size.h}.png`, blob, 'image/png');
  toast(`PNG de ${size.w} × ${size.h} descargado`);
}

export function useSize() {
  return useState<PngSize>(PNG_SIZES[0]);
}

/**
 * Vista previa con la misma proporción y la misma función de dibujo que el PNG.
 * `children` se dibuja encima (por ejemplo, los puntos de una malla).
 */
export function RenderPreview({ paint, size, label, children }: { paint: Paint; size: PngSize; label: string; children?: ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [fontsTick, setFontsTick] = useState(0);
  useEffect(() => void fontsReady().then(() => setFontsTick((t) => t + 1)), []);
  const pw = Math.min(1280, size.w);
  const ph = Math.round((pw * size.h) / size.w);
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    c.width = pw;
    c.height = ph;
    paint(c.getContext('2d')!, pw, ph);
  }, [paint, pw, ph, fontsTick]);
  return (
    <div data-lienzo className="relative mx-auto" style={{ width: `min(100%, calc(70vh * ${size.w / size.h}))`, aspectRatio: `${size.w} / ${size.h}` }}>
      <canvas ref={canvas} role="img" aria-label={label} data-muestra className="block size-full rounded-xl border border-line" />
      {children}
    </div>
  );
}

export function ExportBar({ size, setSize, onPng, extra }: { size: PngSize; setSize: (s: PngSize) => void; onPng: () => void; extra?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end gap-2">
      <label className="flex flex-col gap-1 text-sm font-semibold">
        Tamaño del PNG
        <select className="field font-normal" value={size.id} onChange={(e) => setSize(PNG_SIZES.find((s) => s.id === e.target.value)!)}>
          {PNG_SIZES.map((s) => (
            <option key={s.id} value={s.id}>{s.label}</option>
          ))}
        </select>
      </label>
      <button type="button" className="btn-primary" onClick={onPng}>Descargar PNG</button>
      {extra}
    </div>
  );
}
