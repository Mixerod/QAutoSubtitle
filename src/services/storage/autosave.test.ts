import { describe, expect, it } from 'vitest';
import { DEFAULT_STYLE_CONFIG, type Cue } from '../../core';
import { AUTOSAVE_KEY, AUTOSAVE_MAX_AGE_MS, createAutosave } from './autosave';
import { MemoryKvStore } from './memoryKv';

describe('autosave', () => {
  it('saves, loads, and clears snapshot using a single fixed key', async () => {
    const kv = new MemoryKvStore();
    const autosave = createAutosave(kv, 10);
    const cues: readonly Cue[] = [{ id: '1', start: 0, end: 2, text: 'Hello' }];

    autosave.scheduleSave(cues, DEFAULT_STYLE_CONFIG);
    await autosave.flushNow();

    const loaded = await autosave.load();
    expect(loaded?.cues).toEqual(cues);
    expect(loaded?.style.preset).toBe('classic');

    await autosave.clear();
    expect(await autosave.load()).toBeNull();
  });

  it('expires stale snapshots older than max age', async () => {
    const kv = new MemoryKvStore();
    const autosave = createAutosave(kv, 10);
    await kv.set(AUTOSAVE_KEY, {
      version: 1,
      savedAt: 1000,
      cues: [],
      style: DEFAULT_STYLE_CONFIG,
    });

    const loaded = await autosave.load(1000 + AUTOSAVE_MAX_AGE_MS + 1);
    expect(loaded).toBeNull();
    expect(await kv.get(AUTOSAVE_KEY)).toBeNull();
  });
});
