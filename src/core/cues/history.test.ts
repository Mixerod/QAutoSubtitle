import { describe, expect, it } from 'vitest';
import { createHistory, pushHistory, redoHistory, undoHistory } from './history';

describe('history', () => {
  it('supports push, undo, redo, and clears future on new push', () => {
    let h = createHistory<number>(0);
    h = pushHistory(h, 1);
    h = pushHistory(h, 2);
    expect(h.present).toBe(2);

    h = undoHistory(h);
    expect(h.present).toBe(1);
    h = undoHistory(h);
    expect(h.present).toBe(0);
    h = undoHistory(h);
    expect(h.present).toBe(0);

    h = redoHistory(h);
    expect(h.present).toBe(1);

    h = pushHistory(h, 99);
    expect(h.present).toBe(99);
    expect(h.future).toEqual([]);
  });

  it('caps past snapshots at maxSteps (default 50)', () => {
    let h = createHistory<number>(0);
    for (let i = 1; i <= 60; i++) {
      h = pushHistory(h, i);
    }
    expect(h.past.length).toBe(50);
    expect(h.past[0]).toBe(10);
  });
});
