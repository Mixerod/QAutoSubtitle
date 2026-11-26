import type { Store } from '../state';

export interface KeyboardHandlers {
  readonly togglePlay: () => void;
  readonly seekRelative: (deltaSec: number) => void;
  readonly jumpCue: (direction: -1 | 1) => void;
  readonly openShortcuts: () => void;
  readonly quickExport: () => void;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

export function bindKeyboardShortcuts(store: Store, handlers: KeyboardHandlers): () => void {
  const onKeyDown = (ev: KeyboardEvent): void => {
    const mod = ev.ctrlKey || ev.metaKey;
    if (mod && ev.key.toLowerCase() === 'z' && !ev.shiftKey) {
      if (!isEditableTarget(ev.target)) {
        ev.preventDefault();
        store.dispatch({ type: 'history/undo' });
      }
      return;
    }
    if (mod && (ev.key.toLowerCase() === 'y' || (ev.key.toLowerCase() === 'z' && ev.shiftKey))) {
      if (!isEditableTarget(ev.target)) {
        ev.preventDefault();
        store.dispatch({ type: 'history/redo' });
      }
      return;
    }
    if (mod && ev.key.toLowerCase() === 's') {
      ev.preventDefault();
      handlers.quickExport();
      return;
    }

    if (isEditableTarget(ev.target)) return;

    if (ev.code === 'Space') {
      ev.preventDefault();
      handlers.togglePlay();
    } else if (ev.key === 'ArrowLeft') {
      ev.preventDefault();
      handlers.seekRelative(-5);
    } else if (ev.key === 'ArrowRight') {
      ev.preventDefault();
      handlers.seekRelative(5);
    } else if (ev.key === '[') {
      ev.preventDefault();
      handlers.jumpCue(-1);
    } else if (ev.key === ']') {
      ev.preventDefault();
      handlers.jumpCue(1);
    } else if (ev.key === '?') {
      ev.preventDefault();
      handlers.openShortcuts();
    }
  };

  window.addEventListener('keydown', onKeyDown);
  return () => window.removeEventListener('keydown', onKeyDown);
}
