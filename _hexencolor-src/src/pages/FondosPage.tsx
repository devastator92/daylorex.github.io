import { useCallback, useEffect, useState } from 'react';
import { Radios } from '../components/Controls';
import { downloadPng, ExportBar, RenderPreview, useSize } from '../components/RenderPreview';
import { fileSlug } from '../lib/download';
import { loadNames, nameOf } from '../lib/names-loader';
import { BG_STYLES, paintBackground, type BgStyle } from '../lib/render/backgrounds';
import { useActive } from '../state/store';

export function FondosPage() {
  const p = useActive();
  const [style, setStyle] = useState<BgStyle>('columnas');
  const [variants, setVariants] = useState<Record<string, string>>({});
  const [showHex, setShowHex] = useState(true);
  const [showName, setShowName] = useState(true);
  const [namesReady, setNamesReady] = useState(false);
  const [size, setSize] = useSize();
  useEffect(() => void loadNames().then(() => setNamesReady(true)), []);

  const info = BG_STYLES.find((s) => s.id === style)!;
  const variant = variants[style] ?? info.variants[0]?.id ?? '';
  const key = p?.colors.map((c) => c.hex + (c.name ?? '')).join() ?? '';
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const colors = useCallback(() => (p?.colors ?? []).map((c) => ({ hex: c.hex, name: c.name || nameOf(c.hex)?.name })), [key, namesReady]);
  const paint = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number) => paintBackground(ctx, w, h, colors(), { style, variant, showHex: info.labels && showHex, showName: info.labels && showName }),
    [colors, style, variant, showHex, showName, info.labels],
  );

  if (!p?.colors.length) {
    return (
      <div className="flex flex-col gap-4">
        <h1 tabIndex={-1} className="text-2xl font-extrabold tracking-tight">Fondos de paleta</h1>
        <p>La paleta activa no tiene colores. Agrega algunos en Paleta.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 tabIndex={-1} className="text-2xl font-extrabold tracking-tight">Fondos de paleta</h1>
      <p className="text-muted">Fondos de pantalla hechos con los colores de «{p.name || 'Sin nombre'}». Elige un estilo y descárgalo en PNG.</p>
      <RenderPreview paint={paint} size={size} label={`Vista previa del fondo ${info.nombre.toLowerCase()}`} />
      <div className="card flex flex-col gap-4 p-4">
        <Radios legend="Estilo" value={style} options={BG_STYLES} onChange={setStyle} />
        {info.variants.length > 0 && <Radios legend="Variante" value={variant} options={info.variants} onChange={(v) => setVariants((x) => ({ ...x, [style]: v }))} />}
        {info.labels && (
          <div className="flex flex-wrap gap-4">
            <label className="flex min-h-10 items-center gap-2 text-sm font-semibold">
              <input type="checkbox" checked={showHex} onChange={(e) => setShowHex(e.target.checked)} />
              Mostrar hex
            </label>
            <label className="flex min-h-10 items-center gap-2 text-sm font-semibold">
              <input type="checkbox" checked={showName} onChange={(e) => setShowName(e.target.checked)} />
              Mostrar nombre
            </label>
          </div>
        )}
        <ExportBar size={size} setSize={setSize} onPng={() => downloadPng(paint, size, `${fileSlug(p.name || 'paleta')}-${style}`)} />
        {info.labels && <p className="text-sm text-muted">El nombre es el que le diste al color o, si no tiene, el nombre más cercano de la lista.</p>}
      </div>
    </div>
  );
}
