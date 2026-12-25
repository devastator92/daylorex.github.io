import { useState } from 'react';
import { download, fileSlug } from '../../lib/download';
import { loadNames, nameOf } from '../../lib/names-loader';
import { CMYK_NOTE, encodeShare, toCss, toCsv, toHexList, toJson, toKpl, toScss, toTailwind, toTxt, type ExportColor } from '../../lib/palette/exports';
import type { Palette } from '../../lib/palette/model';
import { cardSize, paintCard } from '../../lib/render/card';
import { fontsReady } from '../RenderPreview';
import { copy, toast } from '../Toast';
import { Section } from './common';

/** Colores con su nombre: el propio o el más cercano de la lista. */
export async function exportColors(p: Palette): Promise<ExportColor[]> {
  await loadNames();
  return p.colors.map((c) => ({ hex: c.hex, name: c.name || nameOf(c.hex)?.name || c.hex }));
}

export const shareUrl = (p: Palette) => `${location.origin}${location.pathname}#/p/${encodeShare(p.name || 'Paleta', p.colors, p.author)}`;

type Item = { label: string; ext: string; type: string; make: (name: string, cs: ExportColor[], p: Palette) => BlobPart | Promise<BlobPart>; suffix?: string };

const GROUPS: { title: string; items: Item[] }[] = [
  {
    title: 'Ficha completa (todos los datos del color y su contraste con blanco y negro)',
    items: [
      { label: 'TXT', ext: 'txt', type: 'text/plain;charset=utf-8', make: (n, cs) => toTxt(n, cs) },
      { label: 'CSV', ext: 'csv', type: 'text/csv;charset=utf-8', make: (_, cs) => '\uFEFF' + toCsv(cs) },
      { label: 'JSON', ext: 'json', type: 'application/json', make: (n, cs, p) => toJson(n, cs, p.author) },
    ],
  },
  {
    title: 'Imagen y programas',
    items: [
      {
        label: 'Tarjeta PNG',
        ext: 'png',
        type: 'image/png',
        suffix: '-tarjeta',
        make: async (n, cs) => {
          await fontsReady();
          const { w, h } = cardSize(cs.length);
          const c = document.createElement('canvas');
          c.width = w;
          c.height = h;
          paintCard(c.getContext('2d')!, n, cs);
          const blob = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/png'));
          if (!blob) throw new Error('png');
          return blob;
        },
      },
      { label: 'Krita (.kpl)', ext: 'kpl', type: 'application/x-krita-palette', make: (n, cs) => toKpl(n, cs) as Uint8Array<ArrayBuffer> },
    ],
  },
  {
    title: 'Código',
    items: [
      { label: 'CSS', ext: 'css', type: 'text/css;charset=utf-8', make: (n, cs) => toCss(n, cs) },
      { label: 'SCSS', ext: 'scss', type: 'text/x-scss;charset=utf-8', make: (n, cs) => toScss(n, cs) },
      { label: 'Tailwind', ext: 'css', type: 'text/css;charset=utf-8', suffix: '-tailwind', make: (n, cs) => toTailwind(n, cs) },
      { label: 'Lista de hex', ext: 'txt', type: 'text/plain;charset=utf-8', suffix: '-hex', make: (_, cs) => toHexList(cs) },
    ],
  },
];

/** 8. Descargar y exportar, y enlace para compartir. */
export function Downloads({ palette }: { palette: Palette }) {
  const [link, setLink] = useState('');
  const name = palette.name || 'Paleta';

  const get = async (it: Item) => {
    try {
      const cs = await exportColors(palette);
      const file = `${fileSlug(name)}${it.suffix ?? ''}.${it.ext}`;
      download(file, await it.make(name, cs, palette), it.type);
      toast(`Descargado ${file}`);
    } catch {
      toast('No se pudo crear el archivo en este navegador.');
    }
  };

  return (
    <Section id="descargar" title="Descargar y exportar" intro={`Todo incluye el nombre de cada color. ${CMYK_NOTE}`}>
      {GROUPS.map((g) => (
        <div key={g.title} className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold">{g.title}</h3>
          <div className="flex flex-wrap gap-2">
            {g.items.map((it) => (
              <button key={it.label} type="button" className="btn" onClick={() => get(it)}>
                {it.label}
              </button>
            ))}
          </div>
        </div>
      ))}
      <div className="flex flex-col gap-2 border-t border-line pt-4">
        <h3 className="font-semibold">Compartir</h3>
        <p className="text-sm text-muted">
          Un enlace de solo lectura con la paleta guardada dentro de la dirección. Quien lo abra verá la paleta y su análisis, y podrá guardar una copia. El enlace muestra la paleta tal como estaba al crearlo y no se puede desactivar.
        </p>
        <button
          type="button"
          className="btn-primary self-start"
          onClick={() => {
            const url = shareUrl(palette);
            setLink(url);
            void copy(url, 'Enlace para compartir');
          }}
        >
          Crear y copiar enlace
        </button>
        {link && (
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Enlace para compartir
            <input className="field mono font-normal" readOnly value={link} onFocus={(e) => e.currentTarget.select()} />
          </label>
        )}
      </div>
    </Section>
  );
}
