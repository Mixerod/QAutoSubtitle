import {
  AppError,
  createHistory,
  getPresetStyle,
  insertCue,
  pushHistory,
  redoHistory,
  removeCue,
  sortCues,
  undoHistory,
  updateCue,
  wordAligner,
  type Cue,
} from '../core';
import type { Action } from './actions';
import type { AppState } from './state';

export function reduce(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'video/loaded':
      return {
        ...state,
        videoFile: action.file,
        videoUrl: action.url,
        duration: action.duration,
        videoWidth: action.width ?? 0,
        videoHeight: action.height ?? 0,
        asrStatus: 'idle',
        asrProgressPct: 0,
        burnStatus: 'idle',
        burnProgressPct: 0,
        cuesHistory: createHistory<readonly Cue[]>([]),
        words: null,
        currentTime: 0,
        playing: false,
        error: null,
        dirty: false,
      };
    case 'video/error':
      return {
        ...state,
        error: action.error,
      };
    case 'model/select':
      return {
        ...state,
        modelId: action.modelId,
      };
    case 'language/select':
      return {
        ...state,
        language: action.language,
      };
    case 'asr/start':
      return {
        ...state,
        asrStatus: 'decoding',
        asrProgressPct: 0,
        cuesHistory: createHistory<readonly Cue[]>([]),
        words: null,
        error: null,
      };
    case 'asr/loadProgress':
      return {
        ...state,
        asrStatus: 'loading',
        asrProgressPct: action.pct,
      };
    case 'asr/loaded':
      return {
        ...state,
        asrStatus: 'transcribing',
        asrBackend: action.backend,
        asrProgressPct: 0,
      };
    case 'asr/progress':
      return {
        ...state,
        asrStatus: 'transcribing',
        asrProgressPct: action.pct,
      };
    case 'asr/chunk': {
      const existing = state.cuesHistory.present;
      let previous = existing[existing.length - 1];
      const ordered = action.cues.every(cue => {
        const valid = !previous || previous.start < cue.start || (previous.start === cue.start && previous.end <= cue.end);
        previous = cue;
        return valid;
      });
      const combined = existing.concat(action.cues);
      const merged = ordered ? combined : sortCues(combined);
      const nextWords = action.words
        ? [...(state.words ?? []), ...action.words]
        : state.words;
      return {
        ...state,
        cuesHistory: createHistory(merged),
        words: nextWords,
        dirty: merged.length > 0,
      };
    }
    case 'asr/done':
      return {
        ...state,
        asrStatus: 'done',
        asrProgressPct: 100,
      };
    case 'asr/cancel':
      return {
        ...state,
        asrStatus: state.cuesHistory.present.length > 0 ? 'done' : 'idle',
        asrProgressPct: 0,
      };
    case 'asr/failed':
      return {
        ...state,
        asrStatus: 'error',
        error: action.error,
      };
    case 'cue/update': {
      try {
        const nextCues = updateCue(state.cuesHistory.present, action.id, action.patch);
        return {
          ...state,
          cuesHistory: pushHistory(state.cuesHistory, nextCues),
          dirty: true,
          error: null,
        };
      } catch (err) {
        const appErr =
          err instanceof AppError
            ? err
            : new AppError('CUE_INVALID', 'Dòng phụ đề không hợp lệ', err);
        return {
          ...state,
          error: appErr,
        };
      }
    }
    case 'cue/insertAfter': {
      const nextCues = insertCue(state.cuesHistory.present, action.id, action.newId);
      return {
        ...state,
        cuesHistory: pushHistory(state.cuesHistory, nextCues),
        dirty: true,
      };
    }
    case 'cue/remove': {
      const nextCues = removeCue(state.cuesHistory.present, action.id);
      return {
        ...state,
        cuesHistory: pushHistory(state.cuesHistory, nextCues),
        dirty: true,
      };
    }
    case 'history/undo':
      return {
        ...state,
        cuesHistory: undoHistory(state.cuesHistory),
        dirty: true,
      };
    case 'history/redo':
      return {
        ...state,
        cuesHistory: redoHistory(state.cuesHistory),
        dirty: true,
      };
    case 'style/patch':
      return {
        ...state,
        style: { ...state.style, ...action.patch, preset: 'custom' },
      };
    case 'style/preset':
      return {
        ...state,
        style:
          action.preset === 'custom'
            ? state.style
            : getPresetStyle(action.preset),
      };
    case 'align/run': {
      try {
        const result = wordAligner.align({
          script: action.script,
          words: state.words ?? [],
        });
        return {
          ...state,
          alignResult: result,
          error: null,
        };
      } catch (err) {
        const appErr =
          err instanceof AppError
            ? err
            : new AppError('ALIGN_NO_WORDS', 'Không có từ nào để căn', err);
        return {
          ...state,
          error: appErr,
        };
      }
    }
    case 'align/apply': {
      if (!state.alignResult || state.alignResult.cues.length === 0) return state;
      const nextCues =
        action.mode === 'replace'
          ? sortCues(state.alignResult.cues)
          : sortCues([...state.cuesHistory.present, ...state.alignResult.cues]);
      return {
        ...state,
        cuesHistory: pushHistory(state.cuesHistory, nextCues),
        dirty: true,
      };
    }
    case 'ui/seek':
      return {
        ...state,
        currentTime: action.time,
        seekRequest: {
          time: action.time,
          seq: (state.seekRequest?.seq ?? 0) + 1,
        },
      };
    case 'ui/subtitlesVisible':
      return {
        ...state,
        subtitlesVisible: action.visible,
      };
    case 'ui/playState':
      return {
        ...state,
        playing: action.playing,
        currentTime: action.currentTime,
      };
    case 'ui/clearError':
      return {
        ...state,
        error: null,
      };
    case 'storage/restored':
      return {
        ...state,
        cuesHistory: createHistory(sortCues(action.cues)),
        style: action.style,
        lastSavedAt: action.savedAt,
        dirty: false,
      };
    case 'storage/saved':
      return {
        ...state,
        lastSavedAt: action.savedAt,
      };
    case 'storage/cleared':
      return {
        ...state,
        lastSavedAt: null,
      };
    case 'burn/start':
      return {
        ...state,
        burnStatus: 'loading',
        burnProgressPct: 0,
        error: null,
      };
    case 'burn/progress':
      return {
        ...state,
        burnStatus: action.status,
        burnProgressPct: action.pct,
      };
    case 'burn/done':
      return {
        ...state,
        burnStatus: 'done',
        burnProgressPct: 100,
      };
    case 'burn/cancel':
      return {
        ...state,
        burnStatus: 'idle',
        burnProgressPct: 0,
      };
    case 'burn/failed':
      return {
        ...state,
        burnStatus: 'error',
        error: action.error,
      };
  }
}
