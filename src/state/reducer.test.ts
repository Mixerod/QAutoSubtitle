import { describe, expect, it } from 'vitest';
import { AppError } from '../core';
import { reduce } from './reducer';
import { initialState } from './state';

describe('state reducer', () => {
  it('appends cues during asr/chunk and supports undo/redo after edits', () => {
    let s = reduce(initialState, { type: 'asr/start' });
    s = reduce(s, {
      type: 'asr/chunk',
      cues: [
        { id: 'c1', start: 0, end: 2, text: 'First' },
        { id: 'c2', start: 3, end: 5, text: 'Second' },
      ],
    });
    s = reduce(s, { type: 'asr/done' });
    expect(s.cuesHistory.present.length).toBe(2);

    s = reduce(s, { type: 'cue/update', id: 'c1', patch: { text: 'Edited' } });
    expect(s.cuesHistory.present[0]?.text).toBe('Edited');

    s = reduce(s, { type: 'history/undo' });
    expect(s.cuesHistory.present[0]?.text).toBe('First');

    s = reduce(s, { type: 'history/redo' });
    expect(s.cuesHistory.present[0]?.text).toBe('Edited');
  });

  it('captures CUE_INVALID error without losing existing cues', () => {
    let s = reduce(initialState, {
      type: 'asr/chunk',
      cues: [{ id: 'c1', start: 1, end: 3, text: 'Keep me' }],
    });
    s = reduce(s, { type: 'cue/update', id: 'c1', patch: { start: 5, end: 2 } });
    expect(s.error).toBeInstanceOf(AppError);
    expect(s.error?.code).toBe('CUE_INVALID');
    expect(s.cuesHistory.present[0]?.text).toBe('Keep me');
  });

  it('defaults language to english and updates language selection', () => {
    expect(initialState.language).toBe('english');
    const s = reduce(initialState, { type: 'language/select', language: 'vietnamese' });
    expect(s.language).toBe('vietnamese');
  });
});

it('preserves timestamp and end-time ordering across late ASR chunks', () => {
  const cue = (id: string, start: number, end: number) => ({ id, start, end, text: id });
  const first = cue('first', 0, 2);
  const state = reduce(initialState, { type: 'asr/chunk', cues: [first, cue('last', 4, 6)] });
  const next = reduce(state, { type: 'asr/chunk', cues: [cue('late', 2, 4), cue('short', 0, 1)] });
  expect(next.cuesHistory.present.map(c => c.id)).toEqual(['short', 'first', 'late', 'last']);
  expect(next.cuesHistory.present[1]).toBe(first);
});
