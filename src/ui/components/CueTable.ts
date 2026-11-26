import { findCueAt, formatTime, parseTime, type Cue } from '../../core';
import type { Store } from '../../state';
import { el } from '../dom';

const VIRTUAL_THRESHOLD = 300;
const ESTIMATED_ROW_HEIGHT = 56;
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

  const renderRows = (): void => {
    const s = store.getState();
    const filtered = getFiltered();
    listWrap.innerHTML = '';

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

    const totalHeight = filtered.length * ESTIMATED_ROW_HEIGHT;
    const spacer = el('div');
    spacer.style.height = `${totalHeight}px`;
    spacer.style.position = 'relative';

    const viewport = el('div');
    viewport.style.position = 'absolute';
    viewport.style.left = '0';
    viewport.style.right = '0';

    const scrollTop = listWrap.scrollTop;
    const viewHeight = listWrap.clientHeight || 500;
    const startIdx = Math.max(0, Math.floor(scrollTop / ESTIMATED_ROW_HEIGHT) - OVERSCAN);
    const endIdx = Math.min(
      filtered.length,
      Math.ceil((scrollTop + viewHeight) / ESTIMATED_ROW_HEIGHT) + OVERSCAN
    );

    viewport.style.top = `${startIdx * ESTIMATED_ROW_HEIGHT}px`;
    for (let i = startIdx; i < endIdx; i++) {
      const cue = filtered[i];
      if (cue) viewport.append(createRow(cue, i));
    }
    spacer.append(viewport);
    listWrap.append(spacer);
  };

  listWrap.addEventListener('scroll', () => {
    if (getFiltered().length > VIRTUAL_THRESHOLD) {
      renderRows();
    }
  });

  const updateActiveHighlight = (timeSec: number): void => {
    const cues = store.getState().cuesHistory.present;
    const found = findCueAt(cues, timeSec);
    const nextId = found?.id ?? null;
    if (nextId === activeCueId) return;
    activeCueId = nextId;

    const rows = listWrap.querySelectorAll<HTMLElement>('.cue-row');
    for (const row of rows) {
      row.classList.toggle('is-active', row.dataset.cueId === activeCueId);
    }

    if (activeCueId && activeCueId !== lastScrolledCueId && store.getState().playing) {
      lastScrolledCueId = activeCueId;
      const target = listWrap.querySelector<HTMLElement>(`[data-cue-id="${activeCueId}"]`);
      target?.scrollIntoView({ block: 'center', behavior: 'auto' });
    }
  };

  store.subscribe((s) => s.cuesHistory.present, renderRows);
  store.subscribe((s) => s.videoFile, renderRows);
  store.subscribe((s) => s.currentTime, updateActiveHighlight);
  renderRows();

  return container;
}
