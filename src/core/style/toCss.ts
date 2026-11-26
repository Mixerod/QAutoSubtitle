import type { StyleConfig } from '../types';

export interface SubtitleCssProperties {
  readonly fontFamily: string;
  readonly fontSize: string;
  readonly color: string;
  readonly fontWeight: string;
  readonly fontStyle: string;
  readonly textShadow: string;
  readonly backgroundColor: string;
  readonly top: string;
  readonly bottom: string;
  readonly textAlign: 'left' | 'center' | 'right';
}

function hexToRgba(hex: string, opacity: number): string {
  const clean = hex.trim().replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    return `rgba(0, 0, 0, ${opacity})`;
  }
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  const clamped = Math.max(0, Math.min(1, opacity));
  return `rgba(${r}, ${g}, ${b}, ${clamped})`;
}

function buildTextShadow(style: StyleConfig): string {
  const shadows: string[] = [];
  if (style.outlineEnabled && style.outlineWidth > 0) {
    const w = style.outlineWidth;
    const c = style.outlineColor;
    shadows.push(
      `-${w}px -${w}px 0 ${c}`,
      `${w}px -${w}px 0 ${c}`,
      `-${w}px ${w}px 0 ${c}`,
      `${w}px ${w}px 0 ${c}`,
      `0 -${w}px 0 ${c}`,
      `0 ${w}px 0 ${c}`,
      `-${w}px 0 0 ${c}`,
      `${w}px 0 0 ${c}`
    );
  }
  if (style.shadow) {
    shadows.push('0 2px 6px rgba(0, 0, 0, 0.85)');
  }
  return shadows.length > 0 ? shadows.join(', ') : 'none';
}

export function styleToCss(
  style: StyleConfig,
  containerHeightPx = 480
): SubtitleCssProperties {
  const fontSizePx =
    style.fontSizeMode === 'percent'
      ? Math.max(12, Number(((containerHeightPx * style.fontSizeValue) / 100).toFixed(1)))
      : style.fontSizeValue;

  const margin = `${Math.max(0, Math.min(40, style.marginPercent))}%`;

  return {
    fontFamily: style.fontFamily,
    fontSize: `${fontSizePx}px`,
    color: style.color,
    fontWeight: style.bold ? '700' : '500',
    fontStyle: style.italic ? 'italic' : 'normal',
    textShadow: buildTextShadow(style),
    backgroundColor: style.bgEnabled ? hexToRgba(style.bgColor, style.bgOpacity) : 'transparent',
    top: style.position === 'top' ? margin : 'auto',
    bottom: style.position === 'bottom' ? margin : 'auto',
    textAlign: style.align,
  };
}
