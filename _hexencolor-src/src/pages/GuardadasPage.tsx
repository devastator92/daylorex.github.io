import { useEffect, useId, useRef, useState } from 'react';
import { ask, promptText } from '../components/Dialogs';
import { IconDownload, IconUpload } from '../components/icons';
import { toast } from '../components/Toast';
import { normalizeHex } from '../lib/color/convert';
import { download } from '../lib/download';
import type { Decision } from '../lib/palette/backup';
import type { Version } from '../lib/palette/history';
import type { Palette } from '../lib/palette/model';
import { go } from '../lib/router';
import { deleteFlow, duplicateFlow, renameFlow } from '../state/actions';
import { store, useApp } from '../state/store';

const fmt = (t: number) => new Date(t).toLocaleString('es-CL', { dateStyle: 'medium', timeStyle: 'short' });

function Strip({ hexes, label }: { hexes: string[]; label: string }) {
  return (
    <div role="img" aria-label={label} className="flex h-10 overflow-hidden rounded-lg border border-line">
      {hexes.length ? hexes.map((h, i) => <span key={i} className="flex-1" style={{ background: h }} />) : <span className="flex-1 bg-surface-2" />}
    </div>
  );
}

function matches(p: Palette, q: string) {
  if (!q) return true;
  const hex = normalizeHex(q);
  const plain = q.replace(/^#/, '').toUpperCase();
  return (
    p.name.toLowerCase().includes(q.toLowerCase()) ||
    p.colors.some((c) => (hex ? c.hex === hex : false) || (plain.length >= 2 && /^[0-9A-F]+$/.test(plain) && c.hex.includes(plain)))
  );
}

function History({ p }: { p: Palette }) {
  const [versions, setVersions] = useState<Version[] | null>(null);
  const reload = () => store.versions(p.id).then(setVersions);
  useEffect(() => {
    void reload();
  }, [p.id, p.updatedAt]);

  return (
    <div className="flex flex-col gap-3 border-t border-line p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold">Historial</h3>
        <button
          type="button"
          className="btn"
          onClick={async () => {
            const label = await promptText('Guardar versión', 'Nombre de la versión', '', 'Guardar');
            if (label) {
              await store.saveVersion(p.id, label);
              toast('Versión guardada');
              void reload();
            }
          }}
        >
          Guardar versión con nombre
        </button>
      </div>
      <p className="text-sm text-muted">Al empezar a editar se guarda el estado anterior. Los cambios con menos de 10 minutos entre sí cuentan como una sola versión. Se conservan las últimas 50 automáticas y todas las que nombres.</p>
      {versions === null ? (
        <p className="text-sm">Cargando…</p>
      ) : versions.length === 0 ? (
        <p className="text-sm">Aún no hay versiones.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {versions.map((v) => (
            <li key={v.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-line p-2">
              <div className="min-w-40 flex-1">
                <p className="text-sm font-semibold">{v.label ?? (v.manual ? 'Versión' : 'Automática')}</p>
                <p className="text-xs text-muted">{fmt(v.at)} · {v.manual ? 'con nombre' : 'automática'} · {v.snapshot.colors.length} colores</p>
              </div>
              <div className="w-40">
                <Strip hexes={v.snapshot.colors.map((c) => c.hex)} label={`Colores: ${v.snapshot.colors.map((c) => c.hex).join(', ') || 'ninguno'}`} />
              </div>
              <button
                type="button"
                className="btn"
                onClick={async () => {
                  await store.restoreVersion(v);
                  toast('Versión restaurada. El estado anterior quedó en el historial.');
                  void reload();
                }}
              >
                Restaurar
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Backup() {
  const file = useRef<HTMLInputElement>(null);
  const id = useId();

  const exportAll = async () => {
    const data = await store.exportBackup();
    const d = new Date().toISOString().slice(0, 10);
    download(`hexencolor-paletas-${d}.json`, JSON.stringify(data, null, 2), 'application/json');
    toast(`Descargadas ${data.paletas.length} paletas`);
  };

  const restore = async (f: File) => {
    let planned;
    try {
      if (f.size > 20 * 1024 * 1024) throw new Error('El archivo es demasiado grande (máximo 20 MB).');
      planned = store.planRestore(await f.text());
    } catch (e) {
      await ask({ title: 'No se pudo restaurar', message: (e as Error).message, buttons: [{ label: 'Entendido', value: 'ok', variant: 'primary' }] });
      return;
    }
    const decisions: Record<string, Decision> = {};
    for (const item of planned.plan) {
      if (item.kind !== 'conflicto') continue;
      const r = await ask({
        title: `«${item.incoming.name}» ya existe con otros cambios`,
        message: `En este navegador: ${item.existing.colors.length} colores, modificada el ${fmt(item.existing.updatedAt)}. En el archivo: ${item.incoming.colors.length} colores, modificada el ${fmt(item.incoming.updatedAt)}.`,
        buttons: [
          { label: 'Omitir', value: 'omitir' },
          { label: 'Reemplazar', value: 'reemplazar', variant: 'danger' },
          { label: 'Conservar ambas', value: 'ambas', variant: 'primary' },
        ],
      });
      decisions[item.incoming.id] = (r.value as Decision) ?? 'omitir';
    }
    const { added, skipped } = await store.applyRestore(planned.plan, planned.versiones, decisions);
    toast(`Restauradas ${added} paletas${skipped ? ` · ${skipped} omitidas o ya estaban` : ''}`);
  };

  return (
    <section aria-labelledby={`${id}-t`} className="card flex flex-col gap-3 p-4">
      <h2 id={`${id}-t`} className="sec-title">Respaldo</h2>
      <p className="text-sm text-muted">Descarga todas tus paletas y su historial en un archivo JSON. Para restaurarlas, en este u otro navegador, carga ese archivo: si una paleta ya existe, se omite; si cambió, te preguntamos qué hacer.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn" onClick={exportAll}>
          <IconDownload width={16} height={16} /> Descargar todas mis paletas
        </button>
        <button type="button" className="btn" onClick={() => file.current?.click()}>
          <IconUpload width={16} height={16} /> Restaurar desde archivo
        </button>
        <input
          ref={file}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) void restore(f);
          }}
        />
      </div>
    </section>
  );
}

export function GuardadasPage() {
  const palettes = useApp((s) => s.palettes);
  const activeId = useApp((s) => s.activeId);
  const [q, setQ] = useState('');
  const [openHistory, setOpenHistory] = useState<string | null>(null);
  const id = useId();
  const list = palettes.filter((p) => matches(p, q.trim()));

  return (
    <div className="flex flex-col gap-6">
      <h1 tabIndex={-1} className="text-2xl font-extrabold tracking-tight">Guardadas</h1>
      <div className="flex flex-col gap-1">
        <label htmlFor={id} className="text-sm font-semibold">Buscar por nombre o hex</label>
        <input id={id} type="search" className="field max-w-md" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Daikeru o #FF2D2D" />
      </div>
      {palettes.length === 0 ? (
        <p>Aún no tienes paletas guardadas. Crea una en Paleta y pulsa «Guardar paleta».</p>
      ) : list.length === 0 ? (
        <p>Ninguna paleta coincide con «{q}».</p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2" aria-label="Paletas guardadas">
          {list.map((p) => (
            <li key={p.id} className="card overflow-hidden">
              <div className="flex flex-col gap-3 p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-lg font-bold">{p.name}</h2>
                  {p.id === activeId && <span className="text-xs font-bold">Activa</span>}
                </div>
                <Strip hexes={p.colors.map((c) => c.hex)} label={`Colores: ${p.colors.map((c) => c.hex).join(', ') || 'ninguno'}`} />
                <p className="text-sm text-muted">
                  {p.colors.length} colores · modificada el {fmt(p.updatedAt)}
                  {p.author ? ` · autor: ${p.author}` : ''}
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => {
                      store.setActive(p.id);
                      go('paleta');
                    }}
                  >
                    Abrir
                  </button>
                  <button type="button" className="btn" onClick={() => renameFlow(p.id, p.name)}>Renombrar</button>
                  <button type="button" className="btn" onClick={() => duplicateFlow(p.id)}>Duplicar</button>
                  <button type="button" className="btn" aria-expanded={openHistory === p.id} onClick={() => setOpenHistory(openHistory === p.id ? null : p.id)}>
                    Historial
                  </button>
                  <button type="button" className="btn-danger" onClick={() => deleteFlow(p.id, p.name)}>Eliminar</button>
                </div>
              </div>
              {openHistory === p.id && <History p={p} />}
            </li>
          ))}
        </ul>
      )}
      <Backup />
    </div>
  );
}
