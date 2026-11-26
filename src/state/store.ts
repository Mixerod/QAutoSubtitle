import { AppError } from '../core';
import { runAlignment } from '../services/align';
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

  let cancelAlignment: (() => void) | null = null;

  const publish = (next: AppState): void => {
    if (!Object.is(next, state)) {
      state = next;
      for (const notify of listeners) {
        notify();
      }
    }
  };

  const dispatch = (action: Action): void => {
    if (['align/run', 'video/loaded', 'asr/start', 'asr/chunk', 'storage/restored'].includes(action.type)) {
      cancelAlignment?.();
      cancelAlignment = null;
    }
    if (action.type === 'align/run' && state.words?.length && action.script.length * state.words.reduce((n, w) => n + w.text.length, 0) > 50_000) {
      publish({ ...state, alignResult: null });
      const failed = (message: string): void => {
        cancelAlignment = null;
        publish({ ...state, error: new AppError('OUT_OF_MEMORY', message) });
      };
      try {
        cancelAlignment = runAlignment({ script: action.script, words: state.words ?? [] }, (result) => {
          cancelAlignment = null;
          publish({ ...state, alignResult: result, error: null });
        }, failed);
      } catch (err) {
        failed(String(err));
      }
      return;
    }
    publish(reduce(state, action));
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
