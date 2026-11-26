import {
  DEFAULT_STYLE_CONFIG,
  createHistory,
  type AlignResult,
  type AppError,
  type Cue,
  type History,
  type ModelId,
  type StyleConfig,
  type Word,
} from '../core';

export type AsrStatus = 'idle' | 'decoding' | 'loading' | 'transcribing' | 'done' | 'error';
export type BurnStatus = 'idle' | 'loading' | 'burning' | 'done' | 'error';

export interface AppState {
  readonly videoFile: File | null;
  readonly videoUrl: string | null;
  readonly duration: number;
  readonly videoWidth: number;
  readonly videoHeight: number;
  readonly modelId: ModelId;
  readonly language: string;
  readonly asrStatus: AsrStatus;
  readonly asrBackend: 'webgpu' | 'wasm' | 'unknown';
  readonly asrProgressPct: number;
  readonly burnStatus: BurnStatus;
  readonly burnProgressPct: number;
  readonly cuesHistory: History<readonly Cue[]>;
  readonly words: readonly Word[] | null;
  readonly style: StyleConfig;
  readonly subtitlesVisible: boolean;
  readonly playing: boolean;
  readonly currentTime: number;
  readonly seekRequest: { readonly time: number; readonly seq: number } | null;
  readonly error: AppError | null;
  readonly dirty: boolean;
  readonly lastSavedAt: number | null;
  readonly alignResult: AlignResult | null;
}

export const initialState: AppState = {
  videoFile: null,
  videoUrl: null,
  duration: 0,
  videoWidth: 0,
  videoHeight: 0,
  modelId: 'whisper-small',
  language: 'english',
  asrStatus: 'idle',
  asrBackend: 'unknown',
  asrProgressPct: 0,
  burnStatus: 'idle',
  burnProgressPct: 0,
  cuesHistory: createHistory<readonly Cue[]>([]),
  words: null,
  style: DEFAULT_STYLE_CONFIG,
  subtitlesVisible: true,
  playing: false,
  currentTime: 0,
  seekRequest: null,
  error: null,
  dirty: false,
  lastSavedAt: null,
  alignResult: null,
};
