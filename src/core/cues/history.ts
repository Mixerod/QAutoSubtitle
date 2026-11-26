export interface History<T> {
  readonly past: readonly T[];
  readonly present: T;
  readonly future: readonly T[];
}

export function createHistory<T>(initial: T): History<T> {
  return {
    past: [],
    present: initial,
    future: [],
  };
}

export function pushHistory<T>(history: History<T>, next: T, maxSteps = 50): History<T> {
  if (Object.is(history.present, next)) {
    return history;
  }
  const past = [...history.past, history.present];
  const trimmed = past.length > maxSteps ? past.slice(past.length - maxSteps) : past;
  return {
    past: trimmed,
    present: next,
    future: [],
  };
}

export function undoHistory<T>(history: History<T>): History<T> {
  if (history.past.length === 0) return history;
  const previous = history.past[history.past.length - 1];
  if (previous === undefined) return history;
  return {
    past: history.past.slice(0, -1),
    present: previous,
    future: [history.present, ...history.future],
  };
}

export function redoHistory<T>(history: History<T>): History<T> {
  if (history.future.length === 0) return history;
  const next = history.future[0];
  if (next === undefined) return history;
  return {
    past: [...history.past, history.present],
    present: next,
    future: history.future.slice(1),
  };
}
