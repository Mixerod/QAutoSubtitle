import { AppError } from '../errors';
import type { Cue } from '../types';

export function validateCue(cue: Cue): string | null {
  if (!Number.isFinite(cue.start) || cue.start < 0) {
    return 'Thời gian bắt đầu không hợp lệ';
  }
  if (!Number.isFinite(cue.end) || cue.end <= cue.start) {
    return 'Thời gian kết thúc phải lớn hơn thời gian bắt đầu';
  }
  return null;
}

export function sortCues(cues: readonly Cue[]): readonly Cue[] {
  return [...cues].sort((a, b) => a.start - b.start || a.end - b.end);
}

export function updateCue(
  cues: readonly Cue[],
  id: string,
  patch: Partial<Pick<Cue, 'text' | 'start' | 'end'>>
): readonly Cue[] {
  let found = false;
  let needsSort = false;
  const next = cues.map((cue) => {
    if (cue.id !== id) return cue;
    found = true;
    const updated: Cue = {
      ...cue,
      ...(patch.text !== undefined ? { text: patch.text } : {}),
      ...(patch.start !== undefined ? { start: patch.start } : {}),
      ...(patch.end !== undefined ? { end: patch.end } : {}),
    };
    const err = validateCue(updated);
    if (err !== null) {
      throw new AppError('CUE_INVALID', err);
    }
    if (updated.start !== cue.start || updated.end !== cue.end) {
      needsSort = true;
    }
    return updated;
  });
  if (!found) return cues;
  return needsSort ? sortCues(next) : next;
}

export function insertCue(
  cues: readonly Cue[],
  afterId: string,
  newId: string
): readonly Cue[] {
  const index = cues.findIndex((c) => c.id === afterId);
  if (index < 0) {
    const last = cues[cues.length - 1];
    const start = last ? last.end : 0;
    return [...cues, { id: newId, start, end: start + 2, text: '' }];
  }
  const current = cues[index];
  if (!current) return cues;
  const nextCue = cues[index + 1];
  const start = current.end;
  const end = nextCue && nextCue.start > start ? Math.min(start + 2, nextCue.start) : start + 2;
  const created: Cue = { id: newId, start, end: Math.max(end, start + 0.5), text: '' };
  return sortCues([...cues.slice(0, index + 1), created, ...cues.slice(index + 1)]);
}

export function removeCue(cues: readonly Cue[], id: string): readonly Cue[] {
  const next = cues.filter((c) => c.id !== id);
  return next.length === cues.length ? cues : next;
}
