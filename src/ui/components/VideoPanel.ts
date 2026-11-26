import { AppError } from '../../core';
import type { Store } from '../../state';
import { el } from '../dom';
import { createSubtitleOverlay } from './SubtitleOverlay';

export interface VideoPanelHandle {
  readonly element: HTMLElement;
  readonly video: HTMLVideoElement;
}

export function createVideoPanel(
  store: Store,
  onSelectFile: (file: File) => void
): VideoPanelHandle {
  const video = el('video', {
    class: 'video-el',
    controls: true,
    playsinline: true,
  }) as HTMLVideoElement;

  const fileInput = el('input', {
    type: 'file',
    accept: 'video/*,audio/*',
    class: 'sr-only',
    'aria-label': 'Chọn tệp video',
  }) as HTMLInputElement;
  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    if (file) {
      onSelectFile(file);
      fileInput.value = '';
    }
  });

  const pickBtn = el('button', { type: 'button', class: 'btn' }, 'Mở video');
  pickBtn.addEventListener('click', () => fileInput.click());

  const dropzone = el(
    'div',
    { class: 'dropzone' },
    el('div', {}, 'Kéo video vào đây hoặc chọn tệp'),
    el('div', { class: 'dropzone-hint' }, 'MP4, WebM, MOV, MP3, WAV'),
    fileInput,
    pickBtn
  );

  const overlay = createSubtitleOverlay(store, video);
  const stage = el('div', { class: 'video-stage' }, video, overlay);
  const pane = el('section', { class: 'video-pane', 'aria-label': 'Video' }, dropzone, stage);

  const handleDrop = (ev: DragEvent): void => {
    ev.preventDefault();
    dropzone.classList.remove('is-dragover');
    const file = ev.dataTransfer?.files?.[0];
    if (file) onSelectFile(file);
  };

  pane.addEventListener('dragover', (ev) => {
    ev.preventDefault();
    dropzone.classList.add('is-dragover');
  });
  pane.addEventListener('dragleave', () => {
    dropzone.classList.remove('is-dragover');
  });
  pane.addEventListener('drop', handleDrop);

  video.addEventListener('play', () => {
    store.dispatch({ type: 'ui/playState', playing: true, currentTime: video.currentTime });
  });
  video.addEventListener('pause', () => {
    store.dispatch({ type: 'ui/playState', playing: false, currentTime: video.currentTime });
  });
  video.addEventListener('ended', () => {
    store.dispatch({ type: 'ui/playState', playing: false, currentTime: video.currentTime });
  });
  video.addEventListener('timeupdate', () => {
    store.dispatch({
      type: 'ui/playState',
      playing: !video.paused,
      currentTime: video.currentTime,
    });
  });
  video.addEventListener('error', () => {
    if (store.getState().videoUrl) {
      store.dispatch({
        type: 'video/error',
        error: new AppError('VIDEO_UNREADABLE', 'Trình duyệt không đọc được file này'),
      });
    }
  });

  let currentUrl: string | null = null;
  store.subscribe(
    (s) => s.videoUrl,
    (url) => {
      if (url === currentUrl) return;
      currentUrl = url;
      if (url) {
        video.src = url;
        dropzone.style.display = 'none';
        stage.style.display = 'flex';
      } else {
        video.removeAttribute('src');
        video.load();
        dropzone.style.display = 'flex';
        stage.style.display = 'none';
      }
    }
  );

  store.subscribe(
    (s) => s.seekRequest,
    (req) => {
      if (req && Number.isFinite(req.time)) {
        video.currentTime = Math.max(0, req.time);
      }
    }
  );

  stage.style.display = 'none';

  return { element: pane, video };
}
