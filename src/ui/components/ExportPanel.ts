import { getExporter, type Exporter } from '../../core';
import type { Store } from '../../state';
import { el } from '../dom';

const EXPORT_OPTIONS: readonly {
  id: Exporter['id'];
  label: string;
  ext: string;
}[] = [
  { id: 'txt-plain', label: 'TXT (chỉ chữ)', ext: '.txt' },
  { id: 'txt-timed', label: 'TXT (có thời gian)', ext: '-timed.txt' },
  { id: 'srt', label: 'SRT', ext: '.srt' },
  { id: 'vtt', label: 'VTT', ext: '.vtt' },
];

export function downloadExport(store: Store, formatId: Exporter['id']): void {
  const s = store.getState();
  const nonEmpty = s.cuesHistory.present.filter((c) => c.text.trim().length > 0);
  if (nonEmpty.length === 0) return;

  const exporter = getExporter(formatId);
  const rawName = s.videoFile?.name ?? 'subtitle';
  const baseName = rawName.replace(/\.[^.]+$/, '') || 'subtitle';
  const content = exporter.format(nonEmpty, { title: baseName, language: s.language });

  const blob = new Blob([content], { type: exporter.mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${baseName}${exporter.extension}`;
  document.body.append(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function createExportPanel(store: Store): HTMLElement {
  let selectedId: Exporter['id'] = 'srt';
  const list = el('div', { class: 'export-list', role: 'radiogroup', 'aria-label': 'Định dạng xuất' });

  for (const opt of EXPORT_OPTIONS) {
    const radio = el('input', {
      type: 'radio',
      name: 'export-format',
      value: opt.id,
      checked: opt.id === selectedId,
    }) as HTMLInputElement;
    radio.addEventListener('change', () => {
      if (radio.checked) selectedId = opt.id;
    });

    const row = el(
      'label',
      { class: 'export-option' },
      el('span', { class: 'export-option-left' }, radio, opt.label),
      el('span', { class: 'export-ext' }, opt.ext)
    );
    list.append(row);
  }

  const reasonEl = el('div', { class: 'export-reason' }, 'Chưa có nội dung.');
  const downloadBtn = el(
    'button',
    { type: 'button', class: 'btn btn-primary' },
    'Tải xuống'
  ) as HTMLButtonElement;
  downloadBtn.addEventListener('click', () => downloadExport(store, selectedId));

  const panel = el('div', { class: 'export-panel' }, list, reasonEl, downloadBtn);

  const sync = (): void => {
    const hasContent = store
      .getState()
      .cuesHistory.present.some((c) => c.text.trim().length > 0);
    downloadBtn.disabled = !hasContent;
    reasonEl.style.display = hasContent ? 'none' : 'block';
  };

  store.subscribe((s) => s.cuesHistory.present, sync);
  sync();

  return panel;
}
