import type { AppError, Cue, ModelId, StyleConfig, StylePreset, Word } from '../core';

export type Action =
  | { readonly type: 'video/loaded'; readonly file: File; readonly url: string; readonly duration: number }
  | { readonly type: 'video/error'; readonly error: AppError }
  | { readonly type: 'model/select'; readonly modelId: ModelId }
  | { readonly type: 'language/select'; readonly language: string }
  | { readonly type: 'asr/start' }
  | { readonly type: 'asr/loadProgress'; readonly pct: number }
  | { readonly type: 'asr/loaded'; readonly backend: 'webgpu' | 'wasm' }
  | { readonly type: 'asr/progress'; readonly pct: number }
  | { readonly type: 'asr/chunk'; readonly cues: readonly Cue[]; readonly words?: readonly Word[] }
  | { readonly type: 'asr/done' }
  | { readonly type: 'asr/cancel' }
  | { readonly type: 'asr/failed'; readonly error: AppError }
  | {
      readonly type: 'cue/update';
      readonly id: string;
      readonly patch: Partial<Pick<Cue, 'text' | 'start' | 'end'>>;
    }
  | { readonly type: 'cue/insertAfter'; readonly id: string; readonly newId: string }
  | { readonly type: 'cue/remove'; readonly id: string }
  | { readonly type: 'history/undo' }
  | { readonly type: 'history/redo' }
  | { readonly type: 'style/patch'; readonly patch: Partial<StyleConfig> }
  | { readonly type: 'style/preset'; readonly preset: StylePreset }
  | { readonly type: 'align/run'; readonly script: string }
  | { readonly type: 'align/apply'; readonly mode: 'replace' | 'add' }
  | { readonly type: 'ui/seek'; readonly time: number }
  | { readonly type: 'ui/subtitlesVisible'; readonly visible: boolean }
  | { readonly type: 'ui/playState'; readonly playing: boolean; readonly currentTime: number }
  | { readonly type: 'ui/clearError' }
  | {
      readonly type: 'storage/restored';
      readonly cues: readonly Cue[];
      readonly style: StyleConfig;
      readonly savedAt: number;
    }
  | { readonly type: 'storage/saved'; readonly savedAt: number }
  | { readonly type: 'storage/cleared' };
