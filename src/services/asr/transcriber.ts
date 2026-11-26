import type { AppError, Cue, ModelId, Word } from '../../core';

export interface TranscribeOptions {
  readonly language: string;
  readonly wantWords: boolean;
}

export type TranscribeEvent =
  | { readonly type: 'progress'; readonly processedSec: number; readonly totalSec: number }
  | { readonly type: 'chunk'; readonly cues: readonly Cue[]; readonly words?: readonly Word[] }
  | { readonly type: 'done' }
  | { readonly type: 'error'; readonly error: AppError };

export interface Transcriber {
  readonly backend: 'webgpu' | 'wasm' | 'unknown';
  load(modelId: ModelId, onProgress: (pct: number) => void): Promise<void>;
  transcribe(
    audio: Float32Array,
    opts: TranscribeOptions,
    onEvent: (e: TranscribeEvent) => void
  ): Promise<void>;
  cancel(): void;
}
