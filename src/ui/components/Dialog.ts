import { trapFocus } from '../a11y';
import { el } from '../dom';

export interface DialogOptions {
  readonly title: string;
  readonly body: string;
  readonly confirmLabel?: string;
  readonly cancelLabel?: string;
  readonly onConfirm?: () => void;
}

export function showDialog(opts: DialogOptions): () => void {
  const close = (): void => {
    untrap();
    backdrop.remove();
  };

  const actions = el('div', { class: 'dialog-actions' });
  if (opts.cancelLabel) {
    const cancelBtn = el('button', { type: 'button', class: 'btn' }, opts.cancelLabel);
    cancelBtn.addEventListener('click', close);
    actions.append(cancelBtn);
  }

  const confirmBtn = el(
    'button',
    { type: 'button', class: 'btn btn-primary' },
    opts.confirmLabel ?? 'Đóng'
  );
  confirmBtn.addEventListener('click', () => {
    opts.onConfirm?.();
    close();
  });
  actions.append(confirmBtn);

  const panel = el(
    'div',
    {
      class: 'dialog-panel',
      role: 'dialog',
      'aria-modal': 'true',
      'aria-label': opts.title,
    },
    el('h2', { class: 'dialog-title' }, opts.title),
    el('div', {}, opts.body),
    actions
  );

  const backdrop = el('div', { class: 'dialog-backdrop' }, panel);
  backdrop.addEventListener('click', (ev) => {
    if (ev.target === backdrop) close();
  });

  document.body.append(backdrop);
  const untrap = trapFocus(panel, close);
  confirmBtn.focus();

  return close;
}
