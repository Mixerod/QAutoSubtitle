import { formatTime } from '../../core';
import type { Store } from '../../state';
import { el } from '../dom';
import { showDialog } from './Dialog';

const STATUS_LABEL: Record<'full' | 'partial' | 'none', string> = {
  full: 'Khớp',
  partial: 'Một phần',
  none: 'Không khớp',
};

const STATUS_CLASS: Record<'full' | 'partial' | 'none', string> = {
  full: 'align-status-full',
  partial: 'align-status-partial',
  none: 'align-status-none',
};

export function createAlignPanel(store: Store): HTMLElement {
  const textarea = el('textarea', {
    class: 'align-textarea',
    rows: '6',
    placeholder: 'Dán script, mỗi câu một dòng.',
    'aria-label': 'Script',
  }) as HTMLTextAreaElement;

  const runBtn = el(
    'button',
    { type: 'button', class: 'btn btn-primary' },
    'Căn theo âm thanh'
  ) as HTMLButtonElement;

  const hintEl = el('div', { class: 'align-hint' }, '');
  hintEl.style.display = 'none';

  runBtn.addEventListener('click', () => {
    const words = store.getState().words;
    if (!words || words.length === 0) {
      hintEl.textContent = 'Không có từ nào để căn. Nhận dạng trước.';
      hintEl.style.display = 'block';
      return;
    }
    hintEl.style.display = 'none';
    store.dispatch({ type: 'align/run', script: textarea.value });
  });

  const tableWrap = el('div', { class: 'align-results' });
  const replaceBtn = el(
    'button',
    { type: 'button', class: 'btn btn-primary' },
    'Thay thế transcript'
  ) as HTMLButtonElement;
  const appendBtn = el(
    'button',
    { type: 'button', class: 'btn' },
    'Thêm vào transcript'
  ) as HTMLButtonElement;
  const actionsRow = el('div', { class: 'align-actions' }, replaceBtn, appendBtn);
  actionsRow.style.display = 'none';

  replaceBtn.addEventListener('click', () => {
    if (store.getState().cuesHistory.present.length > 0) {
      showDialog({
        title: 'Thay thế transcript',
        body: 'Transcript hiện tại sẽ được thay bằng kết quả căn script.',
        confirmLabel: 'Thay thế transcript',
        cancelLabel: 'Hủy',
        onConfirm: () => store.dispatch({ type: 'align/apply', mode: 'replace' }),
      });
    } else {
      store.dispatch({ type: 'align/apply', mode: 'replace' });
    }
  });

  appendBtn.addEventListener('click', () => {
    store.dispatch({ type: 'align/apply', mode: 'add' });
  });

  const panel = el(
    'div',
    { class: 'align-panel' },
    textarea,
    el('div', { class: 'align-run-row' }, runBtn),
    hintEl,
    tableWrap,
    actionsRow
  );

  let renderFrame: number | null = null;
  const renderResults = (): void => {
    if (renderFrame !== null) cancelAnimationFrame(renderFrame);
    renderFrame = null;
    const res = store.getState().alignResult;
    tableWrap.innerHTML = '';
    if (!res || res.cues.length === 0) {
      actionsRow.style.display = 'none';
      return;
    }

    const table = el('table', { class: 'align-table' });
    table.append(
      el(
        'thead',
        {},
        el(
          'tr',
          {},
          el('th', {}, 'Câu'),
          el('th', {}, 'Bắt đầu'),
          el('th', {}, 'Kết thúc'),
          el('th', {}, 'Trạng thái')
        )
      )
    );
    const tbody = el('tbody');
    let i = 0;
    const appendRows = (): void => {
      const end = Math.min(i + 64, res.cues.length);
      for (; i < end; i++) {
        const cue = res.cues[i];
        const st = res.matchStatus[i] ?? 'none';
        if (!cue) continue;
        tbody.append(
          el(
            'tr',
            {},
            el('td', { class: 'align-cell-text' }, cue.text),
            el('td', { class: 'align-cell-time' }, formatTime(cue.start, 'human')),
            el('td', { class: 'align-cell-time' }, formatTime(cue.end, 'human')),
            el('td', { class: STATUS_CLASS[st] }, STATUS_LABEL[st])
          )
        );
      }
      renderFrame = i < res.cues.length ? requestAnimationFrame(appendRows) : null;
    };
    appendRows();
    table.append(tbody);
    tableWrap.append(table);
    actionsRow.style.display = 'flex';
  };

  store.subscribe((s) => s.alignResult, renderResults);
  renderResults();

  return panel;
}
