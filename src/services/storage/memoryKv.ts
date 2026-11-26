import type { KeyValueStore } from './kv';

export class MemoryKvStore implements KeyValueStore {
  private readonly map = new Map<string, unknown>();

  async get<T>(key: string): Promise<T | null> {
    const val = this.map.get(key);
    return val === undefined ? null : (val as T);
  }

  async set<T>(key: string, value: T): Promise<void> {
    this.map.set(key, value);
  }

  async remove(key: string): Promise<void> {
    this.map.delete(key);
  }
}
