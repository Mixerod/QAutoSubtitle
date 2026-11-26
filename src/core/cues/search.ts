import type { Cue } from '../types';

export function findCueAt(cues: readonly Cue[], timeSec: number): Cue | null {
  if (cues.length === 0 || !Number.isFinite(timeSec) || timeSec < 0) {
    return null;
  }
  let lo = 0;
  let hi = cues.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >>> 1;
    const cue = cues[mid];
    if (!cue) break;
    if (timeSec < cue.start) {
      hi = mid - 1;
    } else if (timeSec >= cue.end) {
      lo = mid + 1;
    } else {
      return cue;
    }
  }
  return null;
}
