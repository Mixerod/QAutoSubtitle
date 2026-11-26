import type { Cue } from '../types';

export function indexCueEnds(cues: readonly Cue[]): Float64Array {
  const ends = new Float64Array(cues.length);
  let maximum = 0;
  for (const [i, cue] of cues.entries()) {
    maximum = Math.max(maximum, cue.end);
    ends[i] = maximum;
  }
  return ends;
}

export function findCueAt(cues: readonly Cue[], timeSec: number, ends?: Float64Array): Cue | null {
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
  if (!ends) return cues.find(cue => cue.start <= timeSec && timeSec < cue.end) ?? null;
  lo = 0;
  hi = cues.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if ((ends[mid] ?? 0) <= timeSec) lo = mid + 1;
    else hi = mid;
  }
  const active = cues[lo];
  return active && active.start <= timeSec ? active : null;
}
