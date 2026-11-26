import type { Cue, Word } from '../types';

export interface AlignInput {
  readonly script: string;
  readonly words: readonly Word[];
}

export interface AlignResult {
  readonly cues: readonly Cue[];
  readonly matchStatus: readonly ('full' | 'partial' | 'none')[];
}

export interface Aligner {
  readonly id: string;
  align(input: AlignInput): AlignResult;
}
