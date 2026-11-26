import type { Cue, StyleConfig } from '../../core';
import type { KeyValueStore } from './kv';

export const AUTOSAVE_KEY = 'latest';
export const AUTOSAVE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export interface AutosaveSnapshot {
  readonly version: 1;
  readonly savedAt: number;
  readonly cues: readonly Cue[];
  readonly style: StyleConfig;
}

export interface AutosaveController {
  load(nowMs?: number): Promise<AutosaveSnapshot | null>;
  scheduleSave(cues: readonly Cue[], style: StyleConfig, onSaved?: (savedAt: number) => void): void;
  flushNow(): Promise<void>;
  clear(): Promise<void>;
}

function scheduleIdle(fn: () => void): void {
  if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
    window.requestIdleCallback(fn, { timeout: 2000 });
  } else {
    setTimeout(fn, 0);
  }
}

export function createAutosave(
  store: KeyValueStore,
  debounceMs = 500,
  onError?: (error: unknown) => void
): AutosaveController {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pending: { cues: readonly Cue[]; style: StyleConfig; onSaved?: (savedAt: number) => void } | null = null;
  let generation = 0;
  let writeChain: Promise<void> = Promise.resolve();

  const enqueue = (operation: () => Promise<void>): Promise<void> => {
    const next = writeChain.then(operation);
    writeChain = next.catch(() => undefined);
    return next;
  };

  const writePending = async (ticket: number): Promise<void> => {
    if (!pending || ticket !== generation) return;
    const job = pending;
    pending = null;
    const savedAt = Date.now();
    const snapshot: AutosaveSnapshot = { version: 1, savedAt, cues: job.cues, style: job.style };
    await store.set(AUTOSAVE_KEY, snapshot);
    if (ticket === generation) job.onSaved?.(savedAt);
  };

  return {
    async load(nowMs = Date.now()): Promise<AutosaveSnapshot | null> {
      const data = await store.get<AutosaveSnapshot>(AUTOSAVE_KEY);
      if (!data || data.version !== 1) return null;
      if (nowMs - data.savedAt > AUTOSAVE_MAX_AGE_MS) {
        await store.remove(AUTOSAVE_KEY);
        return null;
      }
      return data;
    },

    scheduleSave(cues, style, onSaved): void {
      const ticket = ++generation;
      pending = onSaved ? { cues, style, onSaved } : { cues, style };
      if (timer !== null) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        scheduleIdle(() => {
          if (ticket !== generation || !pending) return;
          void enqueue(() => writePending(ticket)).catch(error => onError?.(error));
        });
      }, debounceMs);
    },

    async flushNow(): Promise<void> {
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
      if (!pending) return writeChain;
      const ticket = ++generation;
      await enqueue(() => writePending(ticket));
    },

    async clear(): Promise<void> {
      generation++;
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
      pending = null;
      await enqueue(() => store.remove(AUTOSAVE_KEY));
    },
  };
}

export async function clearModelCache(): Promise<void> {
  if (typeof caches === 'undefined') return;
  try {
    await caches.delete('transformers-cache');
  } catch {
    return;
  }
}
