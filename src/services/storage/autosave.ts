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
    (window as Window & { requestIdleCallback: (cb: () => void) => number }).requestIdleCallback(fn);
  } else {
    setTimeout(fn, 0);
  }
}

export function createAutosave(
  store: KeyValueStore,
  debounceMs = 500
): AutosaveController {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pending: { cues: readonly Cue[]; style: StyleConfig; onSaved?: (savedAt: number) => void } | null = null;
  let writeChain: Promise<void> = Promise.resolve();

  const enqueueWrite = (
    cues: readonly Cue[],
    style: StyleConfig,
    onSaved?: (savedAt: number) => void
  ): Promise<void> => {
    writeChain = writeChain.then(async () => {
      const savedAt = Date.now();
      const snapshot: AutosaveSnapshot = {
        version: 1,
        savedAt,
        cues,
        style,
      };
      await store.set(AUTOSAVE_KEY, snapshot);
      onSaved?.(savedAt);
    });
    return writeChain;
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
      pending = onSaved ? { cues, style, onSaved } : { cues, style };
      if (timer !== null) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        const job = pending;
        pending = null;
        if (!job) return;
        scheduleIdle(() => {
          void enqueueWrite(job.cues, job.style, job.onSaved);
        });
      }, debounceMs);
    },

    async flushNow(): Promise<void> {
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
      if (pending) {
        const job = pending;
        pending = null;
        await enqueueWrite(job.cues, job.style, job.onSaved);
      } else {
        await writeChain;
      }
    },

    async clear(): Promise<void> {
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
      pending = null;
      writeChain = writeChain.then(() => store.remove(AUTOSAVE_KEY));
      await writeChain;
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
