import type { Cue, ErrorCode, ModelId, Word } from '../../core';

export const PROTOCOL_VERSION = 1;

export type WorkerRequest =
  | { readonly v: 1; readonly id: number; readonly type: 'load'; readonly modelId: ModelId }
  | {
      readonly v: 1;
      readonly id: number;
      readonly type: 'transcribe';
      readonly audio: Float32Array;
      readonly language: string;
      readonly wantWords: boolean;
    }
  | { readonly v: 1; readonly id: number; readonly type: 'cancel' };

export type WorkerResponse =
  | { readonly v: 1; readonly id: number; readonly type: 'loadProgress'; readonly pct: number }
  | { readonly v: 1; readonly id: number; readonly type: 'loaded'; readonly backend: 'webgpu' | 'wasm' }
  | {
      readonly v: 1;
      readonly id: number;
      readonly type: 'chunk';
      readonly cues: readonly Cue[];
      readonly words?: readonly Word[];
    }
  | {
      readonly v: 1;
      readonly id: number;
      readonly type: 'progress';
      readonly processedSec: number;
      readonly totalSec: number;
    }
  | { readonly v: 1; readonly id: number; readonly type: 'done' }
  | {
      readonly v: 1;
      readonly id: number;
      readonly type: 'error';
      readonly code: ErrorCode;
      readonly message: string;
    };
