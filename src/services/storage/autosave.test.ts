import { describe, expect, it, vi } from 'vitest';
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

  it('clears a snapshot waiting for idle without writing it', async () => {
    vi.useFakeTimers();
    try {
      const kv = new MemoryKvStore();
      const write = vi.spyOn(kv, 'set');
      const autosave = createAutosave(kv, 10);
      autosave.scheduleSave([], DEFAULT_STYLE_CONFIG);
      await vi.advanceTimersByTimeAsync(10);
      await autosave.clear();
      await vi.runAllTimersAsync();
      expect(write).not.toHaveBeenCalled();
      expect(await autosave.load()).toBeNull();
    } finally {
      vi.useRealTimers();
    }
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

it('recovers after a failed write and keeps only the latest queued snapshot', async () => {
  const kv = new MemoryKvStore();
  const write = vi.spyOn(kv, 'set').mockRejectedValueOnce(new Error('quota'));
  const save = createAutosave(kv);
  save.scheduleSave([], DEFAULT_STYLE_CONFIG);
  await expect(save.flushNow()).rejects.toThrow('quota');
  const firstCue = { id: 'a', start: 0, end: 1, text: 'first' };
  save.scheduleSave([firstCue], DEFAULT_STYLE_CONFIG);
  const first = save.flushNow();
  save.scheduleSave([{ ...firstCue, text: 'latest' }], DEFAULT_STYLE_CONFIG);
  await Promise.all([first, save.flushNow()]);
  expect(write).toHaveBeenCalledTimes(2);
  expect((await save.load())?.cues[0]?.text).toBe('latest');
});
