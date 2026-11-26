export interface Cue {
  readonly id: string;
  readonly start: number;
  readonly end: number;
  readonly text: string;
  readonly unmatched?: boolean;
}

export interface Word {
  readonly text: string;
  readonly start: number;
  readonly end: number;
}

export type ModelId = 'whisper-tiny' | 'whisper-base' | 'whisper-small';

export type StylePreset = 'classic' | 'box' | 'yellow' | 'minimal' | 'custom';

export interface StyleConfig {
  readonly preset: StylePreset;
  readonly fontFamily: string;
  readonly fontSizeMode: 'px' | 'percent';
  readonly fontSizeValue: number;
  readonly color: string;
  readonly bold: boolean;
  readonly italic: boolean;
  readonly outlineEnabled: boolean;
  readonly outlineColor: string;
  readonly outlineWidth: number;
  readonly bgEnabled: boolean;
  readonly bgColor: string;
  readonly bgOpacity: number;
  readonly shadow: boolean;
  readonly position: 'bottom' | 'top';
  readonly marginPercent: number;
  readonly align: 'left' | 'center' | 'right';
}
