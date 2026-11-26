import { describe, expect, it } from 'vitest';
import { formatTime, parseTime } from './format';

describe('formatTime', () => {
  it('formats zero seconds for srt, vtt, and human', () => {
    expect(formatTime(0, 'srt')).toBe('00:00:00,000');
    expect(formatTime(0, 'vtt')).toBe('00:00:00.000');
    expect(formatTime(0, 'human')).toBe('00:00:00.000');
  });

  it('formats hours, minutes, seconds, and milliseconds accurately', () => {
    expect(formatTime(3661.5, 'vtt')).toBe('01:01:01.500');
    expect(formatTime(3661.5, 'srt')).toBe('01:01:01,500');
    expect(formatTime(12.345, 'human')).toBe('00:00:12.345');
  });

  it('clamps negative or non-finite values to zero', () => {
    expect(formatTime(-5, 'vtt')).toBe('00:00:00.000');
    expect(formatTime(Number.NaN, 'srt')).toBe('00:00:00,000');
  });
});

describe('parseTime', () => {
  it('parses hh:mm:ss.mmm and hh:mm:ss,mmm', () => {
    expect(parseTime('01:01:01.500')).toBeCloseTo(3661.5, 3);
    expect(parseTime('01:01:01,500')).toBeCloseTo(3661.5, 3);
    expect(parseTime('00:00:00,000')).toBe(0);
  });

  it('parses mm:ss.mmm and numeric seconds', () => {
    expect(parseTime('02:30.250')).toBeCloseTo(150.25, 3);
    expect(parseTime('45.5')).toBeCloseTo(45.5, 3);
  });

  it('returns null for invalid inputs', () => {
    expect(parseTime('')).toBeNull();
    expect(parseTime('abc')).toBeNull();
    expect(parseTime('-1')).toBeNull();
    expect(parseTime('00:65:00.000')).toBeNull();
  });
});
