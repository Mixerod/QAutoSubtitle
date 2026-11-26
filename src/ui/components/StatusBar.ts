import { formatTime } from '../../core';
import type { Store } from '../../state';
import { el } from '../dom';
import { getErrorDisplay } from '../errorMessages';

export function createStatusBar(
  store: Store,
  onTogglePlay: () => void
): HTMLElement {
  const playBtn = el(
    'button',
    { type: 'button', class: 'btn btn-compact', 'aria-label': 'Phát hoặc dừng' },
    'Phát'
  );
  playBtn.addEventListener('click', onTogglePlay);

  const timeEl = el('span', { class: 'statusbar-time' }, '00:00:00.000 / 00:00:00.000');
  const statusText = el('span', { class: 'statusbar-status' }, 'Sẵn sàng');
  const retryBtn = el('button', { type: 'button', class: 'btn btn-compact' }, 'Thử lại');
  retryBtn.style.display = 'none';
  retryBtn.addEventListener('click', () => {
    store.dispatch({ type: 'ui/clearError' });
    store.dispatch({ type: 'asr/start' });
  });

  const toggleSubBtn = el(
    'button',
    { type: 'button', class: 'btn btn-compact', 'aria-label': 'Bật tắt phụ đề' },
    'Phụ đề'
  );
  toggleSubBtn.addEventListener('click', () => {
    store.dispatch({
      type: 'ui/subtitlesVisible',
      visible: !store.getState().subtitlesVisible,
    });
  });

  const rightText = el('span', {}, '');

  const bar = el(
    'footer',
    { class: 'statusbar' },
    el('div', { class: 'statusbar-left' }, playBtn, timeEl),
    el('div', { class: 'statusbar-center' }, statusText, retryBtn),
    el('div', { class: 'statusbar-right' }, toggleSubBtn, rightText)
  );

  const sync = (): void => {
    const s = store.getState();
    playBtn.textContent = s.playing ? 'Dừng' : 'Phát';
    playBtn.disabled = s.videoUrl === null;
    timeEl.textContent = `${formatTime(s.currentTime, 'human')} / ${formatTime(s.duration, 'human')}`;
    statusText.title = s.asrBackend === 'unknown' ? '' : `Backend: ${s.asrBackend.toUpperCase()}`;

    statusText.classList.toggle('status-error', s.error !== null);
    retryBtn.style.display = 'none';

    if (s.error) {
      const disp = getErrorDisplay(s.error.code);
      statusText.textContent = `Lỗi: ${disp.text}`;
      if (disp.actionLabel === 'Thử lại') {
        retryBtn.style.display = 'inline-flex';
      }
    } else if (s.asrStatus === 'decoding') {
      statusText.textContent = 'Đang đọc âm thanh';
    } else if (s.asrStatus === 'loading') {
      statusText.textContent = `Đang tải mô hình ${s.asrProgressPct}%`;
    } else if (s.asrStatus === 'transcribing') {
      statusText.textContent = `Đang nhận dạng ${s.asrProgressPct}%`;
    } else if (s.burnStatus === 'loading') {
      statusText.textContent = `Đang tải bộ mã hóa ${s.burnProgressPct}%`;
    } else if (s.burnStatus === 'burning') {
      statusText.textContent = `Đang đốt phụ đề ${s.burnProgressPct}%`;
    } else {
      statusText.textContent = 'Sẵn sàng';
    }

    toggleSubBtn.classList.toggle('btn-primary', s.subtitlesVisible);
    if (s.lastSavedAt !== null) {
      const d = new Date(s.lastSavedAt);
      const hh = String(d.getHours()).padStart(2, '0');
      const mm = String(d.getMinutes()).padStart(2, '0');
      rightText.textContent = `Đã lưu lúc ${hh}:${mm}`;
    } else {
      rightText.textContent = s.dirty ? 'Chưa lưu' : '';
    }
  };

  store.subscribe((s) => s.playing, sync);
  store.subscribe((s) => s.currentTime, sync);
  store.subscribe((s) => s.duration, sync);
  store.subscribe((s) => s.videoUrl, sync);
  store.subscribe((s) => s.asrStatus, sync);
  store.subscribe((s) => s.asrProgressPct, sync);
  store.subscribe((s) => s.burnStatus, sync);
  store.subscribe((s) => s.burnProgressPct, sync);
  store.subscribe((s) => s.asrBackend, sync);
  store.subscribe((s) => s.error, sync);
  store.subscribe((s) => s.dirty, sync);
  store.subscribe((s) => s.subtitlesVisible, sync);
  store.subscribe((s) => s.lastSavedAt, sync);
  sync();

  return bar;
}
