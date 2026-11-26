import { describe, expect, it } from 'vitest';
import type { Cue } from '../types';
import { findCueAt, indexCueEnds } from './search';

const cues: readonly Cue[] = [
  { id: '1', start: 1.0, end: 3.0, text: 'One' },
  { id: '2', start: 5.0, end: 7.5, text: 'Two' },
  { id: '3', start: 10.0, end: 12.0, text: 'Three' },
];

describe('findCueAt', () => {
  it('finds cues at start, middle, and just before end', () => {
    expect(findCueAt(cues, 1.0)?.id).toBe('1');
    expect(findCueAt(cues, 6.2)?.id).toBe('2');
    expect(findCueAt(cues, 11.999)?.id).toBe('3');
  });

  it('finds an enclosing cue after shorter nested cues have ended', () => {
    const nested = [{ id: 'outer', start: 0, end: 100, text: '' }, ...cues];
    expect(findCueAt(nested, 15)?.id).toBe('outer');
    expect(findCueAt(nested, 15, indexCueEnds(nested))?.id).toBe('outer');
  });

  it('returns null before first, in gaps, and at or after end', () => {
    expect(findCueAt(cues, 0.5)).toBeNull();
    expect(findCueAt(cues, 3.0)).toBeNull();
    expect(findCueAt(cues, 4.0)).toBeNull();
    expect(findCueAt(cues, 12.0)).toBeNull();
    expect(findCueAt([], 1.0)).toBeNull();
  });
});
