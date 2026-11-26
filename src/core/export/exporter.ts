import type { Cue } from '../types';

export interface ExportMeta {
  readonly title: string;
  readonly language: string;
}

export interface Exporter {
  readonly id: 'srt' | 'vtt' | 'txt-plain' | 'txt-timed';
  readonly extension: string;
  readonly mime: string;
  format(cues: readonly Cue[], meta: ExportMeta): string;
}
