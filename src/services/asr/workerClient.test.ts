import { expect, it, vi } from 'vitest';
import { WorkerTranscriber } from './workerClient';

it('terminates a loading worker before accepting another load or cancel', async () => {
  const workers: FakeWorker[] = [];
  class FakeWorker extends EventTarget {
    terminate = vi.fn();
    postMessage = vi.fn();
    constructor() {
      super();
      workers.push(this);
    }
  }
  vi.stubGlobal('Worker', FakeWorker);
  try {
    const client = new WorkerTranscriber(() => new Worker("test"));
    const first = client.load('whisper-tiny', vi.fn());
    const second = client.load('whisper-base', vi.fn());
    expect(workers[0]?.terminate).toHaveBeenCalledTimes(1);
    await expect(first).rejects.toMatchObject({ code: 'TRANSCRIBE_CANCELLED' });
    client.cancel();
    await expect(second).rejects.toMatchObject({ code: 'TRANSCRIBE_CANCELLED' });
    expect(workers[1]?.terminate).toHaveBeenCalledTimes(1);
  } finally {
    vi.unstubAllGlobals();
  }
});

