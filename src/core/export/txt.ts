import { formatTime } from '../time/format';
import type { Cue } from '../types';
import type { Exporter } from './exporter';

export const txtPlainExporter: Exporter = {
  id: 'txt-plain',
  extension: '.txt',
  mime: 'text/plain;charset=utf-8',
  format(cues: readonly Cue[]): string {
    const lines = cues.map((c) => c.text.trim()).filter((t) => t.length > 0);
    if (lines.length === 0) return '\uFEFF';
    return `\uFEFF${lines.join('\n')}\n`;
  },
};

export const txtTimedExporter: Exporter = {
  id: 'txt-timed',
  extension: '-timed.txt',
  mime: 'text/plain;charset=utf-8',
  format(cues: readonly Cue[]): string {
    const lines = cues
      .filter((c) => c.text.trim().length > 0)
      .map(
        (c) =>
          `[${formatTime(c.start, 'human')} → ${formatTime(c.end, 'human')}] ${c.text.trim()}`
      );
    if (lines.length === 0) return '\uFEFF';
    return `\uFEFF${lines.join('\n')}\n`;
  },
};
