import { AppError } from '../core';
import type { Transcriber } from '../services/asr';
import { decodeAudioTo16kMono } from '../services/audio';
import type { Action } from './actions';
import type { AppState } from './state';
import type { EffectHandler } from './store';

export function createEffects(transcriber: Transcriber): EffectHandler {
  let activeRunId = 0;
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
    if (action.type === 'asr/cancel' || action.type === 'video/loaded') {
      decoder?.abort();
      activeRunId++;
      pending = null;
      transcriber.cancel();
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
