export type TimeFormat = 'srt' | 'vtt' | 'human';

export function formatTime(seconds: number, mode: TimeFormat): string {
  const safe = Number.isFinite(seconds) && seconds > 0 ? seconds : 0;
  const totalMs = Math.round(safe * 1000);
  const hours = Math.floor(totalMs / 3_600_000);
  const minutes = Math.floor((totalMs % 3_600_000) / 60_000);
  const secs = Math.floor((totalMs % 60_000) / 1000);
  const ms = totalMs % 1000;
  const sep = mode === 'srt' ? ',' : '.';
  return (
    String(hours).padStart(2, '0') +
    ':' +
    String(minutes).padStart(2, '0') +
    ':' +
    String(secs).padStart(2, '0') +
    sep +
    String(ms).padStart(3, '0')
  );
}

export function parseTime(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed.length === 0) return null;

  if (/^\d+(?:\.\d+)?$/.test(trimmed)) {
    const val = Number(trimmed);
    return Number.isFinite(val) && val >= 0 ? val : null;
  }

  const normalized = trimmed.replace(',', '.');
  const parts = normalized.split(':');
  if (parts.length !== 2 && parts.length !== 3) return null;

  const nums = parts.map((p) => Number(p));
  if (nums.some((n) => !Number.isFinite(n) || n < 0)) return null;

  if (parts.length === 2) {
    const mm = nums[0] ?? 0;
    const ss = nums[1] ?? 0;
    if (mm >= 60 || ss >= 60) return null;
    return mm * 60 + ss;
  }

  const hh = nums[0] ?? 0;
  const mm = nums[1] ?? 0;
  const ss = nums[2] ?? 0;
  if (mm >= 60 || ss >= 60) return null;
  return hh * 3600 + mm * 60 + ss;
}
