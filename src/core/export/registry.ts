import type { Exporter } from './exporter';
import { srtExporter } from './srt';
import { txtPlainExporter, txtTimedExporter } from './txt';
import { vttExporter } from './vtt';

export const EXPORTERS: readonly Exporter[] = [
  txtPlainExporter,
  txtTimedExporter,
  srtExporter,
  vttExporter,
];

export function getExporter(id: Exporter['id']): Exporter {
  switch (id) {
    case 'txt-plain':
      return txtPlainExporter;
    case 'txt-timed':
      return txtTimedExporter;
    case 'srt':
      return srtExporter;
    case 'vtt':
      return vttExporter;
  }
}
