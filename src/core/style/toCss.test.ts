import { describe, expect, it } from 'vitest';
import { DEFAULT_STYLE_CONFIG, getPresetStyle } from './presets';
import { styleToCss } from './toCss';

describe('styleToCss', () => {
  it('converts classic preset to CSS properties with outline text-shadow', () => {
    const css = styleToCss(DEFAULT_STYLE_CONFIG, 720);
    expect(css.color).toBe('#FFFFFF');
    expect(css.fontSize).toBe('32.4px');
    expect(css.textShadow).toContain('#000000');
    expect(css.backgroundColor).toBe('transparent');
    expect(css.bottom).toBe('5%');
  });

  it('converts box preset to rgba background', () => {
    const box = getPresetStyle('box');
    const css = styleToCss(box, 720);
    expect(css.backgroundColor).toBe('rgba(0, 0, 0, 0.7)');
    expect(css.textAlign).toBe('center');
  });

  it('supports px font size mode and top position', () => {
    const css = styleToCss(
      {
        ...DEFAULT_STYLE_CONFIG,
        fontSizeMode: 'px',
        fontSizeValue: 28,
        position: 'top',
        marginPercent: 8,
        bold: true,
        italic: true,
      },
      720
    );
    expect(css.fontSize).toBe('28px');
    expect(css.top).toBe('8%');
    expect(css.bottom).toBe('auto');
    expect(css.fontWeight).toBe('700');
    expect(css.fontStyle).toBe('italic');
  });
});
