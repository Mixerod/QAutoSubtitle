import { findCueAt, indexCueEnds, formatTime, parseTime, type Cue } from '../../core';
import type { Store } from '../../state';
import { el } from '../dom';

const VIRTUAL_THRESHOLD = 300;

const OVERSCAN = 8;

export function createCueTable(
  store: Store,
  createId: () => string
): HTMLElement {
  const searchInput = el('input', {
    type: 'search',
    class: 'input cue-search',
    placeholder: 'Tìm trong transcript',
    'aria-label': 'Tìm trong transcript',
  }) as HTMLInputElement;

  const clearBtn = el('button', { type: 'button', class: 'btn btn-compact' }, 'Xóa');
  clearBtn.style.display = 'none';
  clearBtn.addEventListener('click', () => {
    searchInput.value = '';
    clearBtn.style.display = 'none';
    renderRows();
  });

  searchInput.addEventListener('input', () => {
    clearBtn.style.display = searchInput.value.length > 0 ? 'inline-flex' : 'none';
    renderRows();
  });

  const toolbar = el('div', { class: 'cue-toolbar' }, searchInput, clearBtn);
  const listWrap = el('div', { class: 'cue-list-wrap', role: 'list' });
  const container = el('div', { class: 'tab-content' }, toolbar, listWrap);

  let cueEnds = indexCueEnds(store.getState().cuesHistory.present);
  store.subscribe(s => s.cuesHistory.present, cues => {
    cueEnds = indexCueEnds(cues);
  });

  let activeCueId: string | null = null;
  let lastScrolledCueId: string | null = null;

  const createRow = (cue: Cue, idx: number): HTMLElement => {
    const indexEl = el(
      'span',
      { class: 'cue-index', title: 'Nhảy đến thời điểm này' },
      String(idx + 1)
    );
    indexEl.addEventListener('click', () => {
      store.dispatch({ type: 'ui/seek', time: cue.start });
    });

    const startInput = el('input', {
      type: 'text',
      class: 'cue-time-input',
      value: formatTime(cue.start, 'human'),
      'aria-label': `Bắt đầu dòng ${idx + 1}`,
    }) as HTMLInputElement;

    const endInput = el('input', {
      type: 'text',
      class: 'cue-time-input',
      value: formatTime(cue.end, 'human'),
      'aria-label': `Kết thúc dòng ${idx + 1}`,
    }) as HTMLInputElement;

    const bindTimeInput = (input: HTMLInputElement, field: 'start' | 'end'): void => {
      let committed = input.value;
      const commit = (): void => {
        const parsed = parseTime(input.value);
        if (parsed === null) {
          input.value = committed;
          return;
        }
        store.dispatch({
          type: 'cue/update',
          id: cue.id,
          patch: field === 'start' ? { start: parsed } : { end: parsed },
        });
        committed = input.value;
      };
      input.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter') {
          ev.preventDefault();
          commit();
          input.blur();
        } else if (ev.key === 'Escape') {
          input.value = committed;
          input.blur();
        }
      });
      input.addEventListener('blur', commit);
    };

    bindTimeInput(startInput, 'start');
    bindTimeInput(endInput, 'end');

    const textInput = el('textarea', {
      class: 'cue-text-input',
      rows: '1',
      'aria-label': `Nội dung dòng ${idx + 1}`,
    }) as HTMLTextAreaElement;
    textInput.value = cue.text;
    textInput.addEventListener('change', () => {
      if (textInput.value !== cue.text) {
        store.dispatch({
          type: 'cue/update',
          id: cue.id,
          patch: { text: textInput.value },
        });
      }
    });

    const addBtn = el(
      'button',
      { type: 'button', class: 'btn btn-compact', 'aria-label': 'Thêm dòng' },
      'Thêm dòng'
    );
    addBtn.addEventListener('click', () => {
      store.dispatch({ type: 'cue/insertAfter', id: cue.id, newId: createId() });
    });

    const removeBtn = el(
      'button',
      { type: 'button', class: 'btn btn-compact', 'aria-label': 'Xóa' },
      'Xóa'
    );
    removeBtn.addEventListener('click', () => {
      store.dispatch({ type: 'cue/remove', id: cue.id });
    });

    const row = el(
      'div',
      {
        class: cue.id === activeCueId ? 'cue-row is-active' : 'cue-row',
        role: 'listitem',
        'data-cue-id': cue.id,
      },
      indexEl,
      startInput,
      endInput,
      textInput,
      el('div', { class: 'cue-actions' }, addBtn, removeBtn)
    );
    return row;
  };

  const getFiltered = (): readonly Cue[] => {
    const cues = store.getState().cuesHistory.present;
    const query = searchInput.value.trim().toLowerCase();
    if (!query) return cues;
    return cues.filter((c) => c.text.toLowerCase().includes(query));
  };

  const spacer = el('div', { class: 'cue-spacer' });
  const viewport = el('div', { class: 'cue-viewport' });
  spacer.append(viewport);
  let filtered: readonly Cue[] = [];
  let rowHeight = 56;
  let frame: number | null = null;
  let windowStart = -1;
  let windowEnd = -1;

  const renderWindow = (): void => {
    if (filtered.length <= VIRTUAL_THRESHOLD) return;
    const top = listWrap.scrollTop;
    const start = Math.max(0, Math.floor(top / rowHeight) - OVERSCAN);
    const end = Math.min(filtered.length, Math.ceil((top + listWrap.clientHeight) / rowHeight) + OVERSCAN);
    if (start === windowStart && end === windowEnd) return;
    const refresh = windowStart === -1;
    const previousStart = windowStart;
    const previousEnd = windowEnd;
    windowStart = start;
    windowEnd = end;
    viewport.style.top = `${start * rowHeight}px`;
    if (refresh || end <= previousStart || start >= previousEnd) viewport.replaceChildren();
    else {
      for (let i = previousStart; i < start; i++) viewport.firstChild?.remove();
      for (let i = previousEnd; i > end; i--) viewport.lastChild?.remove();
    }
    const before = document.createDocumentFragment();
    const after = document.createDocumentFragment();
    for (let i = start; i < end; i++) {
      if (!refresh && i >= previousStart && i < previousEnd) continue;
      const cue = filtered[i];
      if (cue) (i < previousStart ? before : after).append(createRow(cue, i));
    }
    viewport.prepend(before);
    viewport.append(after);
  };

  const resizeWindow = (): void => {
    if (filtered.length <= VIRTUAL_THRESHOLD) return;
    rowHeight = parseFloat(getComputedStyle(listWrap).getPropertyValue('--cue-row-height')) || 56;
    spacer.style.height = `${filtered.length * rowHeight}px`;
    renderWindow();
  };

  const renderRows = (): void => {
    const s = store.getState();
    filtered = getFiltered();
    windowStart = -1;
    if (filtered.length > VIRTUAL_THRESHOLD) {
      if (listWrap.firstChild !== spacer) listWrap.replaceChildren(spacer);
      resizeWindow();
      return;
    }
    listWrap.replaceChildren();
    if (filtered.length === 0) {
      const emptyBox = el('div', { class: 'cue-empty' }, 'Chưa có transcript.');
      if (s.videoFile && s.cuesHistory.present.length === 0) {
        const startBtn = el('button', { type: 'button', class: 'btn btn-primary' }, 'Nhận dạng');
        startBtn.addEventListener('click', () => store.dispatch({ type: 'asr/start' }));
        emptyBox.append(startBtn);
      }
      listWrap.append(emptyBox);
      return;
    }

    if (filtered.length <= VIRTUAL_THRESHOLD) {
      const frag = document.createDocumentFragment();
      for (let i = 0; i < filtered.length; i++) {
        const cue = filtered[i];
        if (cue) frag.append(createRow(cue, i));
      }
      listWrap.append(frag);
      return;
    }

  };

  listWrap.addEventListener('scroll', () => {
    if (filtered.length > VIRTUAL_THRESHOLD && frame === null) {
      frame = requestAnimationFrame(() => {
        frame = null;
        renderWindow();
      });
    }
  });
  new ResizeObserver(resizeWindow).observe(listWrap);

  const updateActiveHighlight = (timeSec: number): void => {
    const cues = store.getState().cuesHistory.present;
    const found = findCueAt(cues, timeSec, cueEnds);
    const nextId = found?.id ?? null;
    if (nextId === activeCueId) return;
    activeCueId = nextId;

    const rows = listWrap.querySelectorAll<HTMLElement>('.cue-row');
    for (const row of rows) {
      row.classList.toggle('is-active', row.dataset.cueId === activeCueId);
    }

    if (activeCueId && activeCueId !== lastScrolledCueId && store.getState().playing) {
      lastScrolledCueId = activeCueId;
      if (found && filtered.length > VIRTUAL_THRESHOLD) {
        const index = filtered.indexOf(found);
        if (index >= 0 && (index < windowStart || index >= windowEnd)) {
          listWrap.scrollTop = Math.max(0, index * rowHeight - listWrap.clientHeight / 2);
          renderWindow();
        }
      }
      const target = listWrap.querySelector<HTMLElement>(`[data-cue-id="${CSS.escape(activeCueId)}"]`);
      target?.scrollIntoView({ block: 'center', behavior: 'auto' });
    }
  };

  store.subscribe((s) => s.cuesHistory.present, renderRows);
  store.subscribe((s) => s.videoFile, renderRows);
  store.subscribe((s) => s.currentTime, updateActiveHighlight);
  renderRows();

  return container;
}
