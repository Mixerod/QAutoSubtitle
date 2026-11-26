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

  const burnHeading = el('div', { class: 'export-section-title' }, 'Xuất video MP4 (đốt phụ đề)');
  const burnWarning = el(
    'div',
    { class: 'style-warning' },
    'Video sẽ được mã hóa lại, chất lượng có thể thay đổi'
  );
  const burnProgressBar = el('div', { class: 'export-progress-bar' });
  const burnProgressWrap = el('div', { class: 'export-progress' }, burnProgressBar);
  const burnStatusEl = el('div', { class: 'export-reason' }, '');
  const burnBtn = el(
    'button',
    { type: 'button', class: 'btn' },
    'Xuất MP4'
  ) as HTMLButtonElement;

  burnBtn.addEventListener('click', () => {
    const bs = store.getState().burnStatus;
    if (bs === 'loading' || bs === 'burning') {
      store.dispatch({ type: 'burn/cancel' });
    } else {
      store.dispatch({ type: 'burn/start' });
    }
  });

  const burnSection = el(
    'div',
    { class: 'export-burn-section' },
    burnHeading,
    burnWarning,
    burnProgressWrap,
    burnStatusEl,
    burnBtn
  );

  const panel = el('div', { class: 'export-panel' }, list, reasonEl, downloadBtn, burnSection);

  const sync = (): void => {
    const s = store.getState();
    const hasContent = s.cuesHistory.present.some((c) => c.text.trim().length > 0);
    const hasVideo = s.videoFile !== null;
    const burning = s.burnStatus === 'loading' || s.burnStatus === 'burning';

    downloadBtn.disabled = !hasContent;
    reasonEl.style.display = hasContent ? 'none' : 'block';

    burnBtn.textContent = burning ? 'Hủy' : 'Xuất MP4';
    burnBtn.disabled = !burning && (!hasContent || !hasVideo);
    burnProgressWrap.style.display = burning ? 'block' : 'none';
    burnProgressBar.style.width = burning ? `${s.burnProgressPct}%` : '0%';

    if (s.burnStatus === 'loading') {
      burnStatusEl.style.display = 'block';
      burnStatusEl.textContent = `Đang tải bộ mã hóa ${s.burnProgressPct}%`;
    } else if (s.burnStatus === 'burning') {
      burnStatusEl.style.display = 'block';
      burnStatusEl.textContent = `Đang đốt phụ đề ${s.burnProgressPct}%`;
    } else if (s.burnStatus === 'done') {
      burnStatusEl.style.display = 'block';
      burnStatusEl.textContent = 'Đã xuất xong video MP4';
    } else if (!hasVideo) {
      burnStatusEl.style.display = 'block';
      burnStatusEl.textContent = 'Chưa có video.';
    } else if (!hasContent) {
      burnStatusEl.style.display = 'block';
      burnStatusEl.textContent = 'Chưa có nội dung.';
    } else {
      burnStatusEl.style.display = 'none';
      burnStatusEl.textContent = '';
    }
  };

  store.subscribe((s) => s.cuesHistory.present, sync);
  store.subscribe((s) => s.videoFile, sync);
  store.subscribe((s) => s.burnStatus, sync);
  store.subscribe((s) => s.burnProgressPct, sync);
  sync();

  return panel;
}
