import { ask, confirmAction, promptText } from '../components/Dialogs';
import { toast } from '../components/Toast';
import { store } from './store';

/** "Guardar paleta": pide el nombre (obligatorio) y recién ahí la paleta entra en Guardadas. */
export async function savePaletteFlow(): Promise<boolean> {
  const name = await promptText('Guardar paleta', 'Nombre de la paleta', '', 'Guardar', 'Desde ahora sus cambios se guardan solos en este navegador.');
  if (!name) return false;
  const p = await store.saveDraft(name);
  if (p) toast(`Paleta «${p.name}» guardada`);
  return !!p;
}

/** "Nueva": si hay una paleta sin guardar con contenido, ofrece guardarla, descartarla o cancelar. */
export async function newPaletteFlow() {
  if (store.hasUnsavedDraft()) {
    const r = await ask({
      title: 'Tienes una paleta sin guardar',
      message: 'Si creas una nueva, la paleta actual se perderá.',
      buttons: [
        { label: 'Cancelar', value: 'cancelar' },
        { label: 'Descartar', value: 'descartar', variant: 'danger' },
        { label: 'Guardar primero', value: 'guardar', variant: 'primary' },
      ],
    });
    if (r.value === 'guardar') {
      if (!(await savePaletteFlow())) return;
    } else if (r.value !== 'descartar') return;
  }
  store.newPalette();
}

export async function renameFlow(id: string, current: string) {
  const name = await promptText('Renombrar paleta', 'Nombre de la paleta', current, 'Renombrar');
  if (name) store.rename(id, name);
}

export async function duplicateFlow(id: string) {
  const p = await store.duplicate(id);
  if (p) toast(`Creada «${p.name}»`);
  return p;
}

export async function deleteFlow(id: string, name: string) {
  const ok = await confirmAction('Eliminar paleta', `¿Eliminar «${name}» y su historial? No se puede deshacer.`, 'Eliminar', true);
  if (!ok) return;
  await store.remove(id);
  toast(`Paleta «${name}» eliminada`);
}
