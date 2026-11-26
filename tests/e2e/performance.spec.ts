import { test, expect } from '@playwright/test';

test('keeps 5000 cue rows reachable and editable across viewport changes', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(async () => {
    const storagePath = '/src/services/storage/index.ts';
    const corePath = '/src/core/index.ts';
    const storage: typeof import('../../src/services/storage') = await import(storagePath);
    const core: typeof import('../../src/core') = await import(corePath);
    const save = storage.createAutosave(new storage.IndexedDbKvStore());
    const cues = Array.from({ length: 5000 }, (_, i) => ({
      id: String(i), start: i, end: i + 1, text: 'Long subtitle line '.repeat(12),
    }));
    save.scheduleSave(cues, core.DEFAULT_STYLE_CONFIG);
    await save.flushNow();
  });
  await page.reload();
  const list = page.locator('.cue-list-wrap');
  for (const [width, height] of [[960, 600], [1024, 768], [1280, 720], [1366, 768], [1440, 900], [1536, 864], [1920, 1080], [2560, 1440], [390, 844]] as const) {
    await page.setViewportSize({ width, height });
    await expect(page.locator('.cue-spacer')).toBeVisible();
    await list.evaluate(element => { element.scrollTop = element.scrollHeight; });
    await expect(page.locator('[data-cue-id="4999"] textarea')).toBeInViewport();
    expect(await list.evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1);
    expect(await list.locator('.cue-row').count()).toBeLessThan(40);
  }
  const text = page.locator('[data-cue-id="4999"] textarea');
  await text.fill('Edited at end');
  await text.blur();
  await expect(text).toHaveValue('Edited at end');
});

test('aligns large input through the store and discards a superseded result', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(async () => {
    const path = '/src/state/index.ts';
    const { createStore }: typeof import('../../src/state') = await import(path);
    const store = createStore();
    const words = Array.from({ length: 5000 }, (_, i) => ({ text: 'word' + i, start: i, end: i + 1 }));
    store.dispatch({ type: 'asr/chunk', cues: [], words });
    store.dispatch({ type: 'align/run', script: 'old '.repeat(5000) });
    const ready = new Promise(resolve => store.subscribe(s => s.alignResult, resolve));
    store.dispatch({ type: 'align/run', script: words.map(w => w.text).join(' ') });
    const pending = store.getState().alignResult === null;
    await ready;
    const aligned = store.getState().alignResult;
    return [pending, aligned?.matchStatus[0], aligned?.cues[0]?.end];
  });
  expect(result).toEqual([true, 'full', 5000]);
});

test('decodes stereo audio to transferable 16 kHz mono', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(async () => {
    const path = '/src/services/audio/index.ts';
    const { decodeAudioTo16kMono }: typeof import('../../src/services/audio') = await import(path);
    const bytes = new Uint8Array(44 + 8000 * 4);
    const view = new DataView(bytes.buffer);
    bytes.set(new TextEncoder().encode('RIFF'), 0);
    bytes.set(new TextEncoder().encode('WAVEfmt '), 8);
    bytes.set(new TextEncoder().encode('data'), 36);
    for (const [offset, value] of [[4, bytes.length - 8], [16, 16], [24, 8000], [28, 32000], [40, 32000]] as const) {
      view.setUint32(offset, value, true);
    }
    for (const [offset, value] of [[20, 1], [22, 2], [32, 4], [34, 16]] as const) {
      view.setUint16(offset, value, true);
    }
    for (let i = 44; i < bytes.length; i += 4) view.setInt16(i, 16384, true);
    const pcm = await decodeAudioTo16kMono(new File([bytes], 'stereo.wav'));
    const copy = structuredClone(pcm, { transfer: [pcm.buffer] });
    return { length: copy.length, sample: copy[8000], detached: pcm.byteLength };
  });
  expect(result.length).toBe(16000);
  expect(result.sample).toBeCloseTo(0.25, 4);
  expect(result.detached).toBe(0);
});
