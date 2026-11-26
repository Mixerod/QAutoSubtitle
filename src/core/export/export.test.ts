import { describe, expect, it } from 'vitest';
import type { Cue, ExportMeta } from '../index';
import { getExporter } from './registry';

const meta: ExportMeta = { title: 'demo', language: 'english' };
const cues: readonly Cue[] = [
  { id: '1', start: 0, end: 2.5, text: 'Xin chào thế giới.' },
  { id: '2', start: 3, end: 5.25, text: '   ' },
  { id: '3', start: 6.1, end: 9.0, text: 'Second line.' },
];

describe('exporters', () => {
  it('formats SRT with UTF-8 BOM, sequential indices, and comma timestamps', () => {
    const out = getExporter('srt').format(cues, meta);
    expect(out.startsWith('\uFEFF')).toBe(true);
    expect(out).toBe(
      '\uFEFF1\n00:00:00,000 --> 00:00:02,500\nXin chào thế giới.\n\n2\n00:00:06,100 --> 00:00:09,000\nSecond line.\n'
    );
  });

  it('formats VTT with WEBVTT header and dot timestamps', () => {
    const out = getExporter('vtt').format(cues, meta);
    expect(out).toBe(
      'WEBVTT\n\n00:00:00.000 --> 00:00:02.500\nXin chào thế giới.\n\n00:00:06.100 --> 00:00:09.000\nSecond line.\n'
    );
  });

  it('formats plain TXT and timed TXT with UTF-8 BOM', () => {
    const plain = getExporter('txt-plain').format(cues, meta);
    expect(plain).toBe('\uFEFFXin chào thế giới.\nSecond line.\n');

    const timed = getExporter('txt-timed').format(cues, meta);
    expect(timed).toBe(
      '\uFEFF[00:00:00.000 → 00:00:02.500] Xin chào thế giới.\n[00:00:06.100 → 00:00:09.000] Second line.\n'
    );
  });
});
