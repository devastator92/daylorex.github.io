import { useId, useState } from 'react';
import { FileDrop } from '../components/FileDrop';
import { inkOn } from '../components/PaletteControls';
import { toast } from '../components/Toast';
import { lospecSlug, parsePaletteFile, type LospecResult, type ParsedPalette } from '../lib/palette/formats';
import { cleanName, entry } from '../lib/palette/model';
import { store } from '../state/store';

const FORMATS = 'HEX, GIMP (.gpl), JASC-PAL (.pal), Paint.NET (.txt), CSV, JSON y Krita (.kpl)';

export function ImportarPage() {
  const [parsed, setParsed] = useState<ParsedPalette | null>(null);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [pasted, setPasted] = useState('');
  const [link, setLink] = useState('');
  const [lospec, setLospec] = useState<LospecResult | null>(null);
  const id = useId();

  const read = (fileName: string, bytes: Uint8Array) => {
    try {
      const p = parsePaletteFile(fileName, bytes);
      setParsed(p);
      setName(p.name);
      setError('');
      requestAnimationFrame(() => document.getElementById(`${id}-prev`)?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
    } catch (e) {
      setParsed(null);
      setError((e as Error).message);
    }
  };
  const readFile = async (f: File) => read(f.name, new Uint8Array(await f.arrayBuffer()));

  const colors = () => parsed!.colors.map((c) => entry(c.hex, { name: c.name }));
  const save = async () => {
    const n = cleanName(name);
    if (!n) return setError('Escribe un nombre para la paleta.');
    const p = await store.addSaved(n, colors(), parsed!.author);
    store.setActive(p.id);
    toast(`Guardada «${p.name}» en Guardadas. Ya es tu paleta activa.`);
    setParsed(null);
  };
  const addToActive = () => {
    store.edit((s) => ({ ...s, colors: [...s.colors, ...colors()] }));
    toast(`${parsed!.colors.length} colores agregados a la paleta activa`);
    setParsed(null);
  };

  return (
    <div className="flex flex-col gap-6">
      <h1 tabIndex={-1} className="text-2xl font-extrabold tracking-tight">Importar</h1>
      <p className="text-muted">Trae una paleta desde un archivo. Se lee en tu navegador y verás una vista previa antes de guardarla. Formatos: {FORMATS}.</p>

      <section aria-labelledby={`${id}-file`} className="card flex flex-col gap-3 p-4">
        <h2 id={`${id}-file`} className="sec-title">Desde un archivo</h2>
        <FileDrop accept=".hex,.gpl,.pal,.txt,.csv,.json,.kpl" button="Elegir archivo" onFile={readFile}>
          o arrástralo aquí.
        </FileDrop>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          O pega el contenido (hex, JSON, GPL…)
          <textarea className="field min-h-24 font-normal mono" value={pasted} onChange={(e) => setPasted(e.target.value)} />
        </label>
        <button type="button" className="btn self-start" disabled={!pasted.trim()} onClick={() => read('pegado.txt', new TextEncoder().encode(pasted))}>
          Leer texto pegado
        </button>
        {error && <p role="alert" className="font-semibold text-danger">{error}</p>}
      </section>

      <section aria-labelledby={`${id}-lospec`} className="card flex flex-col gap-3 p-4">
        <h2 id={`${id}-lospec`} className="sec-title">Desde Lospec, en dos pasos</h2>
        <p className="text-sm text-muted">
          HexenColor no se conecta a otros sitios. Por eso la paleta la descargas tú desde Lospec y luego la cargas aquí.
        </p>
        <ol className="flex list-decimal flex-col gap-3 pl-5 text-sm">
          <li>
            <span className="font-semibold">Pega el enlace de la paleta</span> (por ejemplo, https://lospec.com/palette-list/cybergum6) y abre su archivo JSON en una pestaña nueva.
            <form
              className="mt-2 flex flex-wrap items-end gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                setLospec(lospecSlug(link));
              }}
            >
              <label className="flex min-w-0 flex-1 flex-col gap-1 font-semibold">
                Enlace de Lospec
                <input className="field font-normal" value={link} onChange={(e) => (setLink(e.target.value), setLospec(null))} inputMode="url" autoComplete="off" />
              </label>
              <button type="submit" className="btn">Revisar enlace</button>
            </form>
            <div aria-live="polite" className="mt-2">
              {lospec && 'error' in lospec && <p className="font-semibold text-danger">{lospec.error}</p>}
              {lospec && 'slug' in lospec && (
                <div className="flex flex-col gap-2">
                  <p>
                    Paleta: <span className="mono font-semibold">{lospec.slug}</span>
                  </p>
                  <a className="btn-primary self-start" href={lospec.url} target="_blank" rel="noopener noreferrer">
                    Abrir {lospec.slug}.json en Lospec
                  </a>
                  <p className="text-muted">Si Lospec muestra un error o «not found», esa paleta no existe o el nombre está mal escrito.</p>
                </div>
              )}
            </div>
          </li>
          <li>
            <span className="font-semibold">Guarda esa página</span> (Ctrl+S, como archivo .json) y cárgala arriba en «Desde un archivo». También puedes copiar su contenido y pegarlo en el cuadro de texto. Si descargaste el formato HEX de Lospec, sirve igual.
          </li>
        </ol>
      </section>

      {parsed && (
        <section id={`${id}-prev`} aria-labelledby={`${id}-p`} className="card flex scroll-mt-40 flex-col gap-3 p-4">
          <h2 id={`${id}-p`} className="sec-title">Vista previa</h2>
          <p className="text-sm text-muted">
            {parsed.format} · {parsed.colors.length} {parsed.colors.length === 1 ? 'color' : 'colores'}
            {parsed.author ? ` · Autor: ${parsed.author}` : ''}
          </p>
          <label className="flex max-w-md flex-col gap-1 text-sm font-semibold">
            Nombre de la paleta
            <input className="field font-normal" value={name} required onChange={(e) => setName(e.target.value)} />
          </label>
          <ol className="grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-2" aria-label="Colores a importar">
            {parsed.colors.map((c, i) => (
              <li key={i} className="flex flex-col overflow-hidden rounded-xl border border-line">
                <span data-muestra className="flex h-14 items-end p-1.5 mono text-xs font-semibold" style={{ background: c.hex, color: inkOn(c.hex) }}>
                  {c.hex}
                </span>
                <span className="truncate px-2 py-1 text-xs">{c.name ?? 'Sin nombre'}</span>
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-primary" onClick={save}>Guardar en Guardadas</button>
            <button type="button" className="btn" onClick={addToActive}>Agregar a la paleta activa</button>
            <button type="button" className="btn" onClick={() => setParsed(null)}>Descartar</button>
          </div>
        </section>
      )}
    </div>
  );
}
