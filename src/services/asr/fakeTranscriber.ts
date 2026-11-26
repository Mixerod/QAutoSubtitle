import { AppError, type Cue, type ModelId, type Word } from '../../core';
import type { TranscribeEvent, TranscribeOptions, Transcriber } from './transcriber';

export class FakeTranscriber implements Transcriber {
  readonly backend = 'wasm' as const;
  private cancelled = false;

  async load(_modelId: ModelId, onProgress: (pct: number) => void): Promise<void> {
    onProgress(50);
    onProgress(100);
  }

  async transcribe(
    audio: Float32Array,
    opts: TranscribeOptions,
    onEvent: (e: TranscribeEvent) => void
  ): Promise<void> {
    this.cancelled = false;
    const totalSec = Math.max(1, audio.length / 16000);
    await Promise.resolve();
    if (this.cancelled) {
      const err = new AppError('TRANSCRIBE_CANCELLED', 'Cancelled');
      onEvent({ type: 'error', error: err });
      throw err;
    }

    const cues: readonly Cue[] = [
      { id: 'fake-1', start: 0, end: 2.5, text: 'Hello world from fake transcriber.' },
      { id: 'fake-2', start: 2.6, end: 5.0, text: 'Testing subtitle tool.' },
    ];
    const words: readonly Word[] = [
      { text: 'Hello', start: 0, end: 0.6 },
      { text: 'world', start: 0.6, end: 1.2 },
    ];

    onEvent({
      type: 'chunk',
      cues,
      ...(opts.wantWords ? { words } : {}),
    });
    onEvent({ type: 'progress', processedSec: totalSec, totalSec });
    onEvent({ type: 'done' });
  }

  cancel(): void {
    this.cancelled = true;
  }
}
