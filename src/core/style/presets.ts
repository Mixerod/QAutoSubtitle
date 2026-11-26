import type { StyleConfig, StylePreset } from '../types';

export const DEFAULT_STYLE_CONFIG: StyleConfig = {
  preset: 'classic',
  fontFamily: 'Noto Sans, sans-serif',
  fontSizeMode: 'percent',
  fontSizeValue: 4.5,
  color: '#FFFFFF',
  bold: false,
  italic: false,
  outlineEnabled: true,
  outlineColor: '#000000',
  outlineWidth: 2,
  bgEnabled: false,
  bgColor: '#000000',
  bgOpacity: 0.7,
  shadow: false,
  position: 'bottom',
  marginPercent: 5,
  align: 'center',
};

export function getPresetStyle(preset: Exclude<StylePreset, 'custom'>): StyleConfig {
  switch (preset) {
    case 'classic':
      return { ...DEFAULT_STYLE_CONFIG, preset: 'classic' };
    case 'box':
      return {
        ...DEFAULT_STYLE_CONFIG,
        preset: 'box',
        outlineEnabled: false,
        bgEnabled: true,
        bgColor: '#000000',
        bgOpacity: 0.7,
      };
    case 'yellow':
      return {
        ...DEFAULT_STYLE_CONFIG,
        preset: 'yellow',
        color: '#FFE600',
        outlineEnabled: true,
        outlineColor: '#000000',
        outlineWidth: 2,
      };
    case 'minimal':
      return {
        ...DEFAULT_STYLE_CONFIG,
        preset: 'minimal',
        outlineEnabled: false,
        bgEnabled: false,
        shadow: true,
      };
  }
}
