import AlignmentWorker from './worker?worker&inline';
import type { AlignInput, AlignResult } from '../../core';

export function runAlignment(
  input: AlignInput,
  onResult: (result: AlignResult) => void,
  onError: (message: string) => void
): () => void {
  const worker = new AlignmentWorker();
  worker.onmessage = (event: MessageEvent<AlignResult>) => {
    worker.terminate();
    onResult(event.data);
  };
  worker.onerror = (event) => {
    worker.terminate();
    onError(event.message);
  };
  try {
    worker.postMessage(input);
  } catch (err) {
    worker.terminate();
    throw err;
  }
  return () => worker.terminate();
}
