import { AppError } from '../../core';
import type { KeyValueStore } from './kv';

const DB_NAME = 'qautosubtitle_db';
const STORE_NAME = 'autosave';
const DB_VERSION = 1;

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function transact<T>(
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  const db = await openDb();
  if (!db) throw new AppError('STORAGE_UNAVAILABLE', 'IndexedDB unavailable');
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, mode);
      tx.onabort = () => reject(tx.error);
      const request = operation(tx.objectStore(STORE_NAME));
      tx.oncomplete = () => resolve(request.result);
    });
  } catch (error) {
    throw new AppError('STORAGE_UNAVAILABLE', 'IndexedDB transaction failed', error);
  } finally {
    db.close();
  }
}

export class IndexedDbKvStore implements KeyValueStore {
  async get<T>(key: string): Promise<T | null> {
    const value: unknown = await transact('readonly', store => store.get(key));
    return (value as T | undefined) ?? null;
  }

  async set<T>(key: string, value: T): Promise<void> {
    await transact('readwrite', store => store.put(value, key));
  }

  async remove(key: string): Promise<void> {
    await transact('readwrite', store => store.delete(key));
  }
}
