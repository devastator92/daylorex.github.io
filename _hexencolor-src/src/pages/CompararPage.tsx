import { useEffect, useId, useState } from 'react';
import { Chip, SwatchRow } from '../components/paleta/common';
import { comparePalettes, describeDelta } from '../lib/palette/compare';
import type { Version } from '../lib/palette/history';
import { store, useActive, useApp } from '../state/store';

const fmt = (t: number) => new Date(t).toLocaleString('es-CL', { dateStyle: 'medium', timeStyle: 'short' });

export function CompararPage() {
  const active = useActive();
  const { palettes, draft } = useApp((s) => s);
  const all = [...(draft ? [draft] : []), ...palettes];
  const [aId, setAId] = useState(active?.id ?? '');
  const [kind, setKind] = useState<'paleta' | 'version'>('paleta');
  const [bId, setBId] = useState(() => all.find((p) => p.id !== active?.id)?.id ?? '');
  const [versions, setVersions] = useState<Version[]>([]);
  const [vId, setVId] = useState('');
  const id = useId();

  const a = all.find((p) => p.id === aId) ?? active;
  useEffect(() => {
    if (!a) return;
    void store.versions(a.id).then((v) => {
      setVersions(v);
      setVId(v[0]?.id ?? '');
    });
  }, [a?.id, a?.updatedAt]);

  if (!a) return null;
  const label = (p: (typeof all)[number]) => (p.saved ? p.name : p.name ? `${p.name} (sin guardar)` : 'Sin guardar');
  const bSide =
    kind === 'paleta'
      ? (() => {
          const b = all.find((p) => p.id === bId);
          return b ? { title: label(b), hexes: b.colors.map((c) => c.hex) } : null;
        })()
      : (() => {
          const v = versions.find((x) => x.id === vId);
          return v ? { title: `${v.label ?? (v.manual ? 'Versión' : 'Automática')} · ${fmt(v.at)}`, hexes: v.snapshot.colors.map((c) => c.hex) } : null;
        })();
  const aHexes = a.colors.map((c) => c.hex);
  const cmp = bSide ? comparePalettes(aHexes, bSide.hexes) : null;

  return (
    <div className="flex flex-col gap-6">
      <h1 tabIndex={-1} className="text-2xl font-extrabold tracking-tight">Comparar</h1>
      <div className="card flex flex-col gap-4 p-4">
        <div className="flex flex-wrap items-end gap-4">
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Paleta A
            <select className="field font-normal" value={a.id} onChange={(e) => setAId(e.target.value)}>
              {all.map((p) => (
                <option key={p.id} value={p.id}>{label(p)}</option>
              ))}
            </select>
          </label>
          <fieldset className="flex flex-col gap-1">
            <legend className="text-sm font-semibold">Comparar con</legend>
            <div className="flex flex-wrap gap-3 pt-1">
              <label className="flex min-h-10 items-center gap-2 text-sm">
                <input type="radio" name={`${id}-k`} checked={kind === 'paleta'} onChange={() => setKind('paleta')} /> Otra paleta
              </label>
              <label className="flex min-h-10 items-center gap-2 text-sm">
                <input type="radio" name={`${id}-k`} checked={kind === 'version'} onChange={() => setKind('version')} /> Una versión de su historial
              </label>
            </div>
          </fieldset>
          {kind === 'paleta' ? (
            <label className="flex flex-col gap-1 text-sm font-semibold">
              Paleta B
              <select className="field font-normal" value={bId} onChange={(e) => setBId(e.target.value)}>
                <option value="">Elige una paleta</option>
                {all.map((p) => (
                  <option key={p.id} value={p.id}>{label(p)}</option>
                ))}
              </select>
            </label>
          ) : (
            <label className="flex flex-col gap-1 text-sm font-semibold">
              Versión
              <select className="field font-normal" value={vId} onChange={(e) => setVId(e.target.value)} disabled={!versions.length}>
                {!versions.length && <option value="">Esta paleta aún no tiene versiones</option>}
                {versions.map((v) => (
                  <option key={v.id} value={v.id}>
                    {(v.label ?? (v.manual ? 'Versión' : 'Automática')) + ' · ' + fmt(v.at)}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <section aria-labelledby={`${id}-a`} className="card flex flex-col gap-3 p-4">
          <h2 id={`${id}-a`} className="font-bold">A · {label(a)}</h2>
          <SwatchRow hexes={aHexes} label="Colores de A" />
          <p className="text-sm text-muted">{aHexes.length} colores</p>
        </section>
        <section aria-labelledby={`${id}-b`} className="card flex flex-col gap-3 p-4">
          <h2 id={`${id}-b`} className="font-bold">B · {bSide?.title ?? 'sin elegir'}</h2>
          {bSide ? (
            <>
              <SwatchRow hexes={bSide.hexes} label="Colores de B" />
              <p className="text-sm text-muted">{bSide.hexes.length} colores</p>
            </>
          ) : (
            <p className="text-sm">Elige con qué comparar.</p>
          )}
        </section>
      </div>

      {cmp && bSide && (
        <section aria-labelledby={`${id}-d`} className="card flex flex-col gap-4 p-4">
          <h2 id={`${id}-d`} className="sec-title">Diferencias</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              { t: 'En ambas', l: cmp.common },
              { t: 'Solo en A', l: cmp.onlyA },
              { t: 'Solo en B', l: cmp.onlyB },
            ].map((g) => (
              <div key={g.t} className="flex flex-col gap-1">
                <h3 className="text-sm font-semibold">
                  {g.t} <span className="font-normal text-muted">({g.l.length})</span>
                </h3>
                <div className="flex flex-wrap gap-x-3 gap-y-1">{g.l.length ? g.l.map((h) => <Chip key={h} hex={h} />) : <span className="text-sm text-muted">Ninguno</span>}</div>
              </div>
            ))}
          </div>
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Color más parecido">
            <table className="w-full text-sm">
              <caption className="mb-2 text-left font-semibold">El color más parecido de B para cada color de A (CIEDE2000)</caption>
              <thead>
                <tr className="border-b border-line text-left">
                  <th scope="col" className="py-1.5 pr-4">A</th>
                  <th scope="col" className="py-1.5 pr-4">Más parecido en B</th>
                  <th scope="col" className="py-1.5">Diferencia</th>
                </tr>
              </thead>
              <tbody>
                {cmp.matches.map((m) => (
                  <tr key={m.hex} className="border-b border-line last:border-0">
                    <td className="py-1.5 pr-4"><Chip hex={m.hex} /></td>
                    <td className="py-1.5 pr-4">{m.nearest ? <Chip hex={m.nearest} /> : '—'}</td>
                    <td className="py-1.5">{m.nearest ? `${m.distance.toFixed(2)} · ${describeDelta(m.distance)}` : 'B no tiene colores'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
