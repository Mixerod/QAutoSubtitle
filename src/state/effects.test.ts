import { expect, it, vi } from 'vitest';
import { decodeAudioTo16kMono } from '../services/audio';
import { FakeTranscriber } from '../services/asr';
import { createEffects } from './effects';
import { createStore } from './store';

vi.mock('../services/audio', () => ({ decodeAudioTo16kMono: vi.fn() }));

it('waits for cancelled decode and runs only the newest queued request', async () => {
  const decode = vi.mocked(decodeAudioTo16kMono);
  let finish: (pcm: Float32Array) => void = () => undefined;
  decode.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
  decode.mockResolvedValue(new Float32Array(16000));
  const transcriber = new FakeTranscriber();
  const load = vi.spyOn(transcriber, 'load');
  const store = createStore(undefined, createEffects(transcriber));
  store.dispatch({ type: 'video/loaded', file: new File([], 'a.wav'), url: 'video', duration: 1 });
  store.dispatch({ type: 'asr/start' });
  await Promise.resolve();
  store.dispatch({ type: 'asr/cancel' });
  store.dispatch({ type: 'asr/start' });
  store.dispatch({ type: 'asr/start' });
  expect(decode).toHaveBeenCalledTimes(1);
  finish(new Float32Array(16000));
  await vi.waitFor(() => expect(store.getState().asrStatus).toBe('done'));
  expect(decode).toHaveBeenCalledTimes(2);
  expect(load).toHaveBeenCalledTimes(1);
});
