import { formatTime } from '../time/format';
import type { Cue } from '../types';
import type { Exporter } from './exporter';

export const srtExporter: Exporter = {
  id: 'srt',
  extension: '.srt',
  mime: 'application/x-subrip;charset=utf-8',
  format(cues: readonly Cue[]): string {
    const nonEmpty = cues.filter((c) => c.text.trim().length > 0);
    if (nonEmpty.length === 0) return '\uFEFF';
    const blocks = nonEmpty.map((c, idx) => {
      const start = formatTime(c.start, 'srt');
      const end = formatTime(c.end, 'srt');
      return `${idx + 1}\n${start} --> ${end}\n${c.text.trim()}`;
    });
    return `\uFEFF${blocks.join('\n\n')}\n`;
  },
};
