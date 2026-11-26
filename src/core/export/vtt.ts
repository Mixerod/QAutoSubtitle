import { formatTime } from '../time/format';
import type { Cue } from '../types';
import type { Exporter } from './exporter';

export const vttExporter: Exporter = {
  id: 'vtt',
  extension: '.vtt',
  mime: 'text/vtt;charset=utf-8',
  format(cues: readonly Cue[]): string {
    const nonEmpty = cues.filter((c) => c.text.trim().length > 0);
    if (nonEmpty.length === 0) return 'WEBVTT\n';
    const blocks = nonEmpty.map((c) => {
      const start = formatTime(c.start, 'vtt');
      const end = formatTime(c.end, 'vtt');
      return `${start} --> ${end}\n${c.text.trim()}`;
    });
    return `WEBVTT\n\n${blocks.join('\n\n')}\n`;
  },
};
