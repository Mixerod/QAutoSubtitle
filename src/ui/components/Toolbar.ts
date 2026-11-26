import type { ModelId } from '../../core';
import type { Store } from '../../state';
import { el } from '../dom';
import { showDialog } from './Dialog';

const MODEL_OPTIONS: readonly { id: ModelId; label: string }[] = [
  { id: 'whisper-tiny', label: 'Tiny · 44 MB' },
  { id: 'whisper-base', label: 'Base · ~75 MB' },
  { id: 'whisper-small', label: 'Small · ~250 MB' },
];

const LANGUAGE_OPTIONS: readonly { code: string; label: string }[] = [
  { code: 'english', label: 'Tiếng Anh' },
  { code: 'vietnamese', label: 'Tiếng Việt' },
  { code: 'japanese', label: 'Tiếng Nhật' },
  { code: 'korean', label: 'Tiếng Hàn' },
  { code: 'chinese', label: 'Tiếng Trung' },
  { code: 'french', label: 'Tiếng Pháp' },
  { code: 'german', label: 'Tiếng Đức' },
  { code: 'spanish', label: 'Tiếng Tây Ban Nha' },
];

export function createToolbar(
  store: Store,
  onSelectFile: (file: File) => void
): HTMLElement {
  const fileInput = el('input', {
    type: 'file',
    accept: 'video/*,audio/*',
    class: 'sr-only',
    'aria-label': 'Mở video',
  }) as HTMLInputElement;

  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    if (file) {
      onSelectFile(file);
      fileInput.value = '';
    }
  });

  const openBtn = el('button', { type: 'button', class: 'btn' }, 'Mở video');
  openBtn.addEventListener('click', () => fileInput.click());

  const modelSelect = el('select', {
    class: 'select',
    'aria-label': 'Mô hình',
  }) as HTMLSelectElement;
  for (const opt of MODEL_OPTIONS) {
    modelSelect.append(el('option', { value: opt.id }, opt.label));
  }
  modelSelect.value = store.getState().modelId;
  modelSelect.addEventListener('change', () => {
    store.dispatch({ type: 'model/select', modelId: modelSelect.value as ModelId });
  });

  const langSelect = el('select', {
    class: 'select',
    'aria-label': 'Ngôn ngữ',
  }) as HTMLSelectElement;
  for (const opt of LANGUAGE_OPTIONS) {
    langSelect.append(el('option', { value: opt.code }, opt.label));
  }
  langSelect.value = store.getState().language;
  langSelect.addEventListener('change', () => {
    store.dispatch({ type: 'language/select', language: langSelect.value });
  });

  const actionBtn = el(
    'button',
    { type: 'button', class: 'btn btn-primary' },
    'Nhận dạng'
  ) as HTMLButtonElement;

  actionBtn.addEventListener('click', () => {
    const state = store.getState();
    const status = state.asrStatus;
    const busy = status === 'decoding' || status === 'loading' || status === 'transcribing';
    if (busy) {
      store.dispatch({ type: 'asr/cancel' });
    } else if (state.cuesHistory.present.length > 0) {
      showDialog({
        title: 'Nhận dạng lại video?',
        body: 'Thao tác này sẽ thay thế toàn bộ phụ đề và kết quả căn chỉnh hiện có.',
        confirmLabel: 'Nhận dạng lại',
        cancelLabel: 'Hủy',
        onConfirm: () => {
          store.dispatch({ type: 'asr/start' });
        },
      });
    } else {
      store.dispatch({ type: 'asr/start' });
    }
  });

  const progressBar = el('div', { class: 'toolbar-progress-bar' });
  const progressWrap = el('div', { class: 'toolbar-progress' }, progressBar);

  const toolbar = el(
    'header',
    { class: 'toolbar' },
    el('span', { class: 'toolbar-title' }, 'Subtitle Tool'),
    fileInput,
    openBtn,
    el('label', { class: 'toolbar-field' }, 'Mô hình', modelSelect),
    el('label', { class: 'toolbar-field' }, 'Ngôn ngữ', langSelect),
    actionBtn,
    progressWrap
  );

  const sync = (): void => {
    const s = store.getState();
    const busy =
      s.asrStatus === 'decoding' ||
      s.asrStatus === 'loading' ||
      s.asrStatus === 'transcribing';
    modelSelect.value = s.modelId;
    modelSelect.disabled = busy;
    langSelect.value = s.language;
    langSelect.disabled = busy;
    actionBtn.textContent = busy ? 'Hủy' : 'Nhận dạng';
    actionBtn.disabled = !busy && s.videoFile === null;
    progressBar.style.width = busy ? `${s.asrProgressPct}%` : '0%';
  };

  store.subscribe((s) => s.videoFile, sync);
  store.subscribe((s) => s.asrStatus, sync);
  store.subscribe((s) => s.asrProgressPct, sync);
  store.subscribe((s) => s.modelId, sync);
  store.subscribe((s) => s.language, sync);
  sync();

  return toolbar;
}
