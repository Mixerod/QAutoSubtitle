import { describe, expect, it } from 'vitest';
import { DEFAULT_STYLE_CONFIG, getPresetStyle } from '../style/presets';
import type { Cue } from '../types';
import { formatAss } from './ass';

describe('formatAss', () => {
  const sampleCues: readonly Cue[] = [
    { id: '1', start: 0.5, end: 3.25, text: 'Hello world' },
    { id: '2', start: 4, end: 8.75, text: 'Tiếng Việt\ncó dấu' },
    { id: '3', start: 9, end: 10, text: '   ' },
    { id: '4', start: 12, end: 12, text: 'Invalid zero duration' },
  ];

  it('outputs valid ASS header, styles, and dialogue lines', () => {
    const ass = formatAss(sampleCues, DEFAULT_STYLE_CONFIG, {
      title: 'Demo',
      language: 'english',
    });

    expect(ass).toContain('[Script Info]');
    expect(ass).toContain('Title: Demo');
    expect(ass).toContain('PlayResX: 1280');
    expect(ass).toContain('PlayResY: 720');
    expect(ass).toContain('[V4+ Styles]');
    expect(ass).toContain('[Events]');
    expect(ass).toContain('Dialogue: 0,0:00:00.50,0:00:03.25,Default,,0,0,0,,Hello world');
    expect(ass).toContain('Dialogue: 0,0:00:04.00,0:00:08.75,Default,,0,0,0,,Tiếng Việt\\Ncó dấu');
    expect(ass).not.toContain('Invalid zero duration');
  });

  it('maps StyleConfig colors, box background, position, and alignment', () => {
    const boxStyle = {
      ...getPresetStyle('box'),
      color: '#FFFF00',
      bgColor: '#112233',
      bgOpacity: 0.5,
      position: 'top' as const,
      align: 'right' as const,
      marginPercent: 10,
      bold: true,
      italic: true,
    };
    const ass = formatAss(sampleCues, boxStyle, { title: 'Box', language: 'vietnamese' }, {
      width: 720,
      height: 1280,
    });

    expect(ass).toContain('PlayResX: 720');
    expect(ass).toContain('PlayResY: 1280');
    expect(ass).toContain('&H0000FFFF');
    expect(ass).toContain('&H80332211');
    expect(ass).toContain(',-1,-1,0,0,100,100,0,0,3,');
    expect(ass).toContain(',9,36,36,128,1');
  });

  it('uses px font size mode and outline when bg is disabled', () => {
    const style = {
      ...DEFAULT_STYLE_CONFIG,
      fontSizeMode: 'px' as const,
      fontSizeValue: 32,
      outlineEnabled: true,
      outlineColor: '#FF0000',
      outlineWidth: 3,
      bgEnabled: false,
      shadow: false,
    };
    const ass = formatAss(sampleCues, style, { title: 'Px', language: 'english' });
    expect(ass).toContain(',32,');
    expect(ass).toContain('&H000000FF');
    expect(ass).toContain(',1,3,0,2,');
  });
});
