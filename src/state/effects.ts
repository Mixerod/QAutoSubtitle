import { AppError, formatAss } from '../core';
import type { Transcriber } from '../services/asr';
import { decodeAudioTo16kMono } from '../services/audio';
import type { VideoBurner } from '../services/ffmpeg';
import type { Action } from './actions';
import type { AppState } from './state';
import type { EffectHandler } from './store';

export function createEffects(
  transcriber: Transcriber,
  burner?: VideoBurner,
  onBurned?: (blob: Blob, filename: string) => void
): EffectHandler {
  let activeRunId = 0;
  let activeBurnId = 0;
  let decoder: AbortController | null = null;
  let running = false;
  let pending: (() => Promise<void>) | null = null;

  const drain = async (): Promise<void> => {
    if (running) return;
    running = true;
    try {
      while (pending) {
        const job = pending;
        pending = null;
        await job();
      }
    } finally {
      running = false;
    }
  };

  return (action, getState, dispatch) => {
    if (action.type === 'video/loaded') {
      decoder?.abort();
      activeRunId++;
      activeBurnId++;
      pending = null;
      transcriber.cancel();
      burner?.cancel();
      return;
    }

    if (action.type === 'asr/cancel') {
      decoder?.abort();
      activeRunId++;
      pending = null;
      transcriber.cancel();
      return;
    }

    if (action.type === 'burn/cancel') {
      activeBurnId++;
      burner?.cancel();
      return;
    }

    if (action.type === 'burn/start') {
      if (!burner) return;
      const burnId = ++activeBurnId;
      const state = getState();
      const nonEmpty = state.cuesHistory.present.filter((c) => c.text.trim().length > 0);
      if (!state.videoFile || nonEmpty.length === 0) {
        dispatch({
          type: 'burn/failed',
          error: new AppError('BURN_FAILED', 'Chưa có video hoặc phụ đề để xuất MP4'),
        });
        return;
      }
      void runBurnJob(burnId, state, burner, dispatch, () => activeBurnId, onBurned);
      return;
    }

    if (action.type === 'asr/start') {
      decoder?.abort();
      decoder = new AbortController();
      const signal = decoder.signal;
      const runId = ++activeRunId;
      const state = getState();
      if (!state.videoFile) {
        dispatch({
          type: 'asr/failed',
          error: new AppError('VIDEO_UNREADABLE', 'Chưa có video để nhận dạng'),
        });
        return;
      }

      transcriber.cancel();
      pending = () => runAsrJob(runId, state, transcriber, dispatch, () => activeRunId, signal);
      void drain();
    }
  };
}

async function runAsrJob(
  runId: number,
  state: AppState,
  transcriber: Transcriber,
  dispatch: (a: Action) => void,
  getActiveRunId: () => number,
  signal: AbortSignal
): Promise<void> {
  try {
    if (!state.videoFile) return;
    const pcm = await decodeAudioTo16kMono(state.videoFile, signal, state.duration);
    if (runId !== getActiveRunId()) return;

    await transcriber.load(state.modelId, (pct) => {
      if (runId !== getActiveRunId()) return;
      dispatch({ type: 'asr/loadProgress', pct });
    });
    if (runId !== getActiveRunId()) return;

    let reportedBackend = transcriber.backend;
    dispatch({
      type: 'asr/loaded',
      backend: transcriber.backend === 'unknown' ? 'wasm' : transcriber.backend,
    });

    await transcriber.transcribe(
      pcm,
      { language: state.language, wantWords: true },
      (ev) => {
        if (runId !== getActiveRunId()) return;
        if (ev.type === 'chunk') {
          dispatch({
            type: 'asr/chunk',
            cues: ev.cues,
            ...(ev.words ? { words: ev.words } : {}),
          });
        } else if (ev.type === 'progress') {
          if (reportedBackend !== transcriber.backend && transcriber.backend !== 'unknown') {
            reportedBackend = transcriber.backend;
            dispatch({ type: 'asr/loaded', backend: transcriber.backend });
          }
          const pct = ev.totalSec > 0 ? Math.min(100, Math.round((ev.processedSec / ev.totalSec) * 100)) : 0;
          dispatch({ type: 'asr/progress', pct });
        } else if (ev.type === 'done') {
          dispatch({ type: 'asr/done' });
        } else if (ev.type === 'error' && ev.error.code !== 'TRANSCRIBE_CANCELLED') {
          dispatch({ type: 'asr/failed', error: ev.error });
        }
      }
    );
  } catch (err) {
    if (runId !== getActiveRunId()) return;
    if (err instanceof AppError && err.code === 'TRANSCRIBE_CANCELLED') return;
    const appErr =
      err instanceof AppError
        ? err
        : new AppError('TRANSCRIBE_FAILED', err instanceof Error ? err.message : 'Lỗi nhận dạng', err);
    dispatch({ type: 'asr/failed', error: appErr });
  }
}

async function runBurnJob(
  burnId: number,
  state: AppState,
  burner: VideoBurner,
  dispatch: (a: Action) => void,
  getActiveBurnId: () => number,
  onBurned?: (blob: Blob, filename: string) => void
): Promise<void> {
  try {
    if (!state.videoFile) return;
    const rawName = state.videoFile.name;
    const baseName = rawName.replace(/\.[^.]+$/, '') || 'subtitle';
    const nonEmpty = state.cuesHistory.present.filter((c) => c.text.trim().length > 0);
    const dimensions =
      state.videoWidth > 0 && state.videoHeight > 0
        ? { width: state.videoWidth, height: state.videoHeight }
        : { width: 1280, height: 720 };
    const ass = formatAss(nonEmpty, state.style, { title: baseName, language: state.language }, dimensions);

    const blob = await burner.burn(state.videoFile, ass, (ev) => {
      if (burnId !== getActiveBurnId()) return;
      dispatch({ type: 'burn/progress', status: ev.type, pct: ev.pct });
    });
    if (burnId !== getActiveBurnId()) return;
    onBurned?.(blob, `${baseName}-subtitled.mp4`);
    dispatch({ type: 'burn/done' });
  } catch (err) {
    if (burnId !== getActiveBurnId()) return;
    if (err instanceof AppError && err.code === 'BURN_CANCELLED') return;
    const appErr =
      err instanceof AppError
        ? err
        : new AppError('BURN_FAILED', err instanceof Error ? err.message : 'Lỗi xuất video MP4', err);
    dispatch({ type: 'burn/failed', error: appErr });
  }
}
