import type { Cue, StyleConfig } from '../types';
import type { ExportMeta } from './exporter';

export interface VideoDimensions {
  readonly width: number;
  readonly height: number;
}

function hexToAssColor(hex: string, opacity = 1): string {
  const clean = hex.trim().replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    const alpha = Math.round((1 - Math.max(0, Math.min(1, opacity))) * 255)
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();
    return `&H${alpha}000000`;
  }
  const rr = clean.slice(0, 2).toUpperCase();
  const gg = clean.slice(2, 4).toUpperCase();
  const bb = clean.slice(4, 6).toUpperCase();
  const alpha = Math.round((1 - Math.max(0, Math.min(1, opacity))) * 255)
    .toString(16)
    .padStart(2, '0')
    .toUpperCase();
  return `&H${alpha}${bb}${gg}${rr}`;
}

function formatAssTime(sec: number): string {
  const safe = Math.max(0, sec);
  const totalCs = Math.round(safe * 100);
  const cs = totalCs % 100;
  const totalSec = Math.floor(totalCs / 100);
  const s = totalSec % 60;
  const totalMin = Math.floor(totalSec / 60);
  const m = totalMin % 60;
  const h = Math.floor(totalMin / 60);
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

function resolveAlignment(position: StyleConfig['position'], align: StyleConfig['align']): number {
  const col = align === 'left' ? 1 : align === 'center' ? 2 : 3;
  return position === 'bottom' ? col : col + 6;
}

function resolveFontName(fontFamily: string): string {
  const first = fontFamily.split(',')[0]?.trim().replace(/^["']|["']$/g, '') ?? '';
  if (!first || first === 'system-ui' || first === 'sans-serif') {
    return 'Noto Sans';
  }
  return first;
}

function escapeAssText(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\{/g, '\\{')
    .replace(/\}/g, '\\}')
    .replace(/\n/g, '\\N');
}

export function formatAss(
  cues: readonly Cue[],
  style: StyleConfig,
  meta: ExportMeta,
  dimensions: VideoDimensions = { width: 1280, height: 720 }
): string {
  const playResX = Math.max(1, Math.round(dimensions.width));
  const playResY = Math.max(1, Math.round(dimensions.height));
  const fontSize =
    style.fontSizeMode === 'percent'
      ? Math.max(12, Math.round((playResY * style.fontSizeValue) / 100))
      : Math.max(12, Math.round(style.fontSizeValue));

  const fontName = resolveFontName(style.fontFamily);
  const primaryColour = hexToAssColor(style.color, 1);
  const outlineColour = style.bgEnabled
    ? hexToAssColor(style.bgColor, style.bgOpacity)
    : hexToAssColor(style.outlineColor, 1);
  const backColour = style.bgEnabled
    ? hexToAssColor(style.bgColor, style.bgOpacity)
    : style.shadow
      ? '&H80000000'
      : '&H00000000';

  const bold = style.bold ? -1 : 0;
  const italic = style.italic ? -1 : 0;
  const borderStyle = style.bgEnabled ? 3 : 1;
  const outline = style.bgEnabled ? 8 : style.outlineEnabled ? Math.max(0, style.outlineWidth) : 0;
  const shadow = style.bgEnabled ? 0 : style.shadow ? 2 : 0;
  const alignment = resolveAlignment(style.position, style.align);
  const marginH = Math.round(playResX * 0.05);
  const marginV = Math.round((playResY * Math.max(0, Math.min(40, style.marginPercent))) / 100);

  const lines: string[] = [
    '[Script Info]',
    'ScriptType: v4.00+',
    `Title: ${meta.title}`,
    `PlayResX: ${playResX}`,
    `PlayResY: ${playResY}`,
    'WrapStyle: 0',
    'ScaledBorderAndShadow: yes',
    '',
    '[V4+ Styles]',
    'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
    `Style: Default,${fontName},${fontSize},${primaryColour},&H000000FF,${outlineColour},${backColour},${bold},${italic},0,0,100,100,0,0,${borderStyle},${outline},${shadow},${alignment},${marginH},${marginH},${marginV},1`,
    '',
    '[Events]',
    'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
  ];

  for (const cue of cues) {
    const trimmed = cue.text.trim();
    if (!trimmed || cue.end <= cue.start) continue;
    const start = formatAssTime(cue.start);
    const end = formatAssTime(cue.end);
    lines.push(`Dialogue: 0,${start},${end},Default,,0,0,0,,${escapeAssText(trimmed)}`);
  }

  return `${lines.join('\n')}\n`;
}
