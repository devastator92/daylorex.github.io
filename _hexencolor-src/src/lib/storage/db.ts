import { openDB, type IDBPDatabase } from 'idb';
import type { Palette } from '../palette/model';
import type { Version } from '../palette/history';

// El dominio se comparte con la portada y los juegos: todo lleva el prefijo "hexencolor".
export const DB_NAME = 'hexencolor';
const DB_VERSION = 1;
type Store = 'paletas' | 'versiones' | 'degradados' | 'mallas' | 'meta';

export interface Storage {
  persistent: boolean;
  getAll<T>(store: Exclude<Store, 'meta'>): Promise<T[]>;
  put<T extends { id: string }>(store: Exclude<Store, 'meta'>, value: T): Promise<void>;
  delete(store: Exclude<Store, 'meta'>, id: string): Promise<void>;
  getMeta<T>(key: string): Promise<T | undefined>;
  setMeta(key: string, value: unknown): Promise<void>;
  versionsOf(paletteId: string): Promise<Version[]>;
}

class IdbStorage implements Storage {
  persistent = true;
  constructor(private db: IDBPDatabase) {}
  getAll<T>(store: Exclude<Store, 'meta'>) {
    return this.db.getAll(store) as Promise<T[]>;
  }
  async put<T extends { id: string }>(store: Exclude<Store, 'meta'>, value: T) {
    await this.db.put(store, value);
  }
  async delete(store: Exclude<Store, 'meta'>, id: string) {
    await this.db.delete(store, id);
  }
  getMeta<T>(key: string) {
    return this.db.get('meta', key) as Promise<T | undefined>;
  }
  async setMeta(key: string, value: unknown) {
    if (value === undefined) await this.db.delete('meta', key);
    else await this.db.put('meta', value, key);
  }
  versionsOf(paletteId: string) {
    return this.db.getAllFromIndex('versiones', 'porPaleta', paletteId) as Promise<Version[]>;
  }
}

/** Si el navegador no permite guardar, el sitio sigue funcionando en memoria y lo avisa. */
export class MemoryStorage implements Storage {
  persistent = false;
  private stores = new Map<string, Map<string, unknown>>();
  private s(name: string) {
    if (!this.stores.has(name)) this.stores.set(name, new Map());
    return this.stores.get(name)!;
  }
  async getAll<T>(store: Exclude<Store, 'meta'>) {
    return [...this.s(store).values()].map((v) => structuredClone(v)) as T[];
  }
  async put<T extends { id: string }>(store: Exclude<Store, 'meta'>, value: T) {
    this.s(store).set(value.id, structuredClone(value));
  }
  async delete(store: Exclude<Store, 'meta'>, id: string) {
    this.s(store).delete(id);
  }
  async getMeta<T>(key: string) {
    return structuredClone(this.s('meta').get(key)) as T | undefined;
  }
  async setMeta(key: string, value: unknown) {
    if (value === undefined) this.s('meta').delete(key);
    else this.s('meta').set(key, structuredClone(value));
  }
  async versionsOf(paletteId: string) {
    return (await this.getAll<Version>('versiones')).filter((v) => v.paletteId === paletteId);
  }
}

export async function openStorage(): Promise<Storage> {
  try {
    if (typeof indexedDB === 'undefined') throw new Error('sin IndexedDB');
    const db = await openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        db.createObjectStore('paletas', { keyPath: 'id' });
        const v = db.createObjectStore('versiones', { keyPath: 'id' });
        v.createIndex('porPaleta', 'paletteId');
        db.createObjectStore('degradados', { keyPath: 'id' });
        db.createObjectStore('mallas', { keyPath: 'id' });
        db.createObjectStore('meta');
      },
    });
    // Prueba de escritura: algunos modos privados abren la base pero fallan al escribir.
    await db.put('meta', Date.now(), 'prueba');
    return new IdbStorage(db);
  } catch {
    return new MemoryStorage();
  }
}

export type { Palette };
