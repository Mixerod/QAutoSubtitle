export function createLiveAnnouncer(): {
  element: HTMLElement;
  announce: (text: string) => void;
} {
  const element = document.createElement('div');
  element.className = 'sr-only';
  element.setAttribute('aria-live', 'polite');
  element.setAttribute('aria-atomic', 'true');
  return {
    element,
    announce: (text: string) => {
      element.textContent = text;
    },
  };
}

export function trapFocus(container: HTMLElement, onEscape: () => void): () => void {
  const onKeyDown = (ev: KeyboardEvent): void => {
    if (ev.key === 'Escape') {
      ev.preventDefault();
      onEscape();
      return;
    }
    if (ev.key !== 'Tab') return;
    const focusables = Array.from(
      container.querySelectorAll<HTMLElement>(
        'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'
      )
    );
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (!first || !last) return;

    if (ev.shiftKey && document.activeElement === first) {
      ev.preventDefault();
      last.focus();
    } else if (!ev.shiftKey && document.activeElement === last) {
      ev.preventDefault();
      first.focus();
    }
  };
  document.addEventListener('keydown', onKeyDown);
  return () => document.removeEventListener('keydown', onKeyDown);
}
