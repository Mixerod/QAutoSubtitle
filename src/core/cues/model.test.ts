import { describe, expect, it } from 'vitest';
import type { Cue } from '../types';
import { insertCue, removeCue, sortCues, updateCue, validateCue } from './model';

const baseCues: readonly Cue[] = [
  { id: 'c1', start: 1, end: 3, text: 'First' },
  { id: 'c2', start: 5, end: 8, text: 'Second' },
];

describe('validateCue', () => {
  it('accepts valid cue', () => {
    expect(validateCue({ id: 'c1', start: 0, end: 1.5, text: 'Hello' })).toBeNull();
  });

  it('rejects negative start or end <= start', () => {
    expect(validateCue({ id: 'c1', start: -1, end: 1, text: 'Hi' })).not.toBeNull();
    expect(validateCue({ id: 'c1', start: 2, end: 2, text: 'Hi' })).not.toBeNull();
    expect(validateCue({ id: 'c1', start: 3, end: 2, text: 'Hi' })).not.toBeNull();
  });
});

describe('sortCues', () => {
  it('sorts cues by start ascending without mutating input', () => {
    const unsorted: readonly Cue[] = [
      { id: 'b', start: 10, end: 12, text: 'B' },
      { id: 'a', start: 2, end: 4, text: 'A' },
    ];
    const sorted = sortCues(unsorted);
    expect(sorted.map((c) => c.id)).toEqual(['a', 'b']);
    expect(unsorted[0]?.id).toBe('b');
  });
});

describe('updateCue', () => {
  it('updates text and re-sorts when start changes', () => {
    const next = updateCue(baseCues, 'c2', { start: 0.5, end: 0.9, text: 'Moved' });
    expect(next.map((c) => c.id)).toEqual(['c2', 'c1']);
    expect(next[0]?.text).toBe('Moved');
  });

  it('throws AppError CUE_INVALID when end <= start', () => {
    expect(() => updateCue(baseCues, 'c1', { start: 4, end: 3 })).toThrowError();
  });
});

describe('insertCue & removeCue', () => {
  it('inserts a new cue after target and removes by id', () => {
    const inserted = insertCue(baseCues, 'c1', 'c3');
    expect(inserted.length).toBe(3);
    expect(inserted[1]?.id).toBe('c3');
    expect(inserted[1]?.start).toBeGreaterThanOrEqual(3);
    expect(inserted[1]?.end).toBeGreaterThan(inserted[1]?.start ?? 0);

    const removed = removeCue(inserted, 'c3');
    expect(removed).toEqual(baseCues);
  });
});
