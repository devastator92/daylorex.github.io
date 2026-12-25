import { newId, type Snapshot } from './model';

export type Version = {
  id: string;
  paletteId: string;
  at: number;
  manual: boolean;
  label?: string;
  snapshot: Snapshot;
};

export const GROUP_MS = 10 * 60 * 1000;
export const MAX_AUTO = 50;

/** Al empezar a editar se guarda el estado anterior; las ediciones a menos de 10 min entre sí son una sola versión. */
export const startsNewVersion = (lastEditAt: number | undefined, now: number) =>
  lastEditAt === undefined || now - lastEditAt >= GROUP_MS;

export const makeVersion = (paletteId: string, snap: Snapshot, manual: boolean, label?: string, at = Date.now()): Version => ({
  id: newId(),
  paletteId,
  at,
  manual,
  label,
  snapshot: snap,
});

/** Ids de versiones automáticas que sobran (se conservan las 50 más recientes y todas las manuales). */
export function autoToPrune(versions: Version[]): string[] {
  return versions
    .filter((v) => !v.manual)
    .sort((a, b) => b.at - a.at)
    .slice(MAX_AUTO)
    .map((v) => v.id);
}
