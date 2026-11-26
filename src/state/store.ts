import type { Action } from './actions';
import { reduce } from './reducer';
import { initialState, type AppState } from './state';

export type EffectHandler = (
  action: Action,
  getState: () => AppState,
  dispatch: (action: Action) => void
) => void;

export interface Store {
  getState(): AppState;
  dispatch(action: Action): void;
  subscribe<T>(selector: (state: AppState) => T, listener: (value: T) => void): () => void;
}

export function createStore(
  initial: AppState = initialState,
  onAction?: EffectHandler
): Store {
  let state = initial;
  const listeners = new Set<() => void>();

  const getState = (): AppState => state;

  const dispatch = (action: Action): void => {
    const next = reduce(state, action);
    if (!Object.is(next, state)) {
      state = next;
      for (const notify of listeners) {
        notify();
      }
    }
    if (onAction) {
      onAction(action, getState, dispatch);
    }
  };

  const subscribe = <T>(
    selector: (s: AppState) => T,
    listener: (value: T) => void
  ): (() => void) => {
    let current = selector(state);
    const wrapped = (): void => {
      const next = selector(state);
      if (!Object.is(current, next)) {
        current = next;
        listener(next);
      }
    };
    listeners.add(wrapped);
    return () => {
      listeners.delete(wrapped);
    };
  };

  return { getState, dispatch, subscribe };
}
