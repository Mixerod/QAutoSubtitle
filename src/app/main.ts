import { AppError } from '../core';
import { FakeTranscriber, WorkerTranscriber } from '../services/asr';
import { FfmpegVideoBurner, clearFfmpegCache } from '../services/ffmpeg';
import { IndexedDbKvStore, clearModelCache, createAutosave } from '../services/storage';
import { createVideoUrl, revokeVideoUrl } from '../services/video';
import { createEffects, createStore } from '../state';
import { mountApp } from '../ui';

declare global {
  interface Window {
    __USE_FAKE_ASR__?: boolean;
  }
}

const root = document.getElementById('app');
if (root) {
  const transcriber = window.__USE_FAKE_ASR__
    ? new FakeTranscriber()
    : new WorkerTranscriber();

  const downloadBlob = (blob: Blob, filename: string): void => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.append(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  let storeRef: ReturnType<typeof createStore> | null = null;
  const burner = new FfmpegVideoBurner();
  const effects = createEffects(transcriber, burner, downloadBlob);
  const store = createStore(undefined, effects);
  storeRef = store;

  const storageFailed = (cause: unknown): void => {
    store.dispatch({ type: 'video/error', error: new AppError('STORAGE_UNAVAILABLE', 'Storage failed', cause) });
  };
  const autosave = createAutosave(new IndexedDbKvStore(), 500, storageFailed);
  let restoring = true;

  void autosave.load().then((snapshot) => {
    if (snapshot) {
      store.dispatch({
        type: 'storage/restored',
        cues: snapshot.cues,
        style: snapshot.style,
        savedAt: snapshot.savedAt,
      });
    }
  }).catch(storageFailed).finally(() => {
    restoring = false;
  });

  const scheduleAutosave = (): void => {
    if (restoring) return;
    const s = store.getState();
    autosave.scheduleSave(s.cuesHistory.present, s.style, (savedAt) => {
      store.dispatch({ type: 'storage/saved', savedAt });
    });
  };

  store.subscribe((s) => s.cuesHistory.present, scheduleAutosave);
  store.subscribe((s) => s.style, scheduleAutosave);

  let currentObjectUrl: string | null = null;

  const onSelectFile = (file: File): void => {
    const nextUrl = createVideoUrl(file);
    const probe = document.createElement('video');
    probe.preload = 'metadata';
    probe.src = nextUrl;

    const cleanupProbe = (): void => {
      probe.removeEventListener('loadedmetadata', onMeta);
      probe.removeEventListener('error', onErr);
    };

    const onMeta = (): void => {
      cleanupProbe();
      revokeVideoUrl(currentObjectUrl);
      currentObjectUrl = nextUrl;
      const duration = Number.isFinite(probe.duration) ? probe.duration : 0;
      storeRef?.dispatch({
        type: 'video/loaded',
        file,
        url: nextUrl,
        duration,
        width: probe.videoWidth,
        height: probe.videoHeight,
      });
    };

    const onErr = (): void => {
      cleanupProbe();
      revokeVideoUrl(nextUrl);
      storeRef?.dispatch({
        type: 'video/error',
        error: new AppError('VIDEO_UNREADABLE', 'Trình duyệt không đọc được file này'),
      });
    };

    probe.addEventListener('loadedmetadata', onMeta);
    probe.addEventListener('error', onErr);
  };

  const onClearStorage = (): void => {
    void autosave.clear().then(() => Promise.all([clearModelCache(), clearFfmpegCache()])).then(() => {
      store.dispatch({ type: 'storage/cleared' });
    }).catch(storageFailed);
  };

  mountApp(root, store, {
    onSelectFile,
    onClearStorage,
    createId: () => crypto.randomUUID(),
  });
}
