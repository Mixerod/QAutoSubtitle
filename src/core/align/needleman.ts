import type { DualToken } from './normalize';

const MATCH_EXACT = 2;
const MATCH_ASCII = 1;
const MISMATCH = -1;
const GAP = -1;

const DIR_DIAG = 1;
const DIR_UP = 2;
const DIR_LEFT = 3;

function scoreTokens(a: DualToken, b: DualToken): number {
  if (a.norm === b.norm) return MATCH_EXACT;
  if (a.ascii === b.ascii) return MATCH_ASCII;
  return MISMATCH;
}

function crossingColumn(
  script: readonly DualToken[], transcript: readonly DualToken[],
  first: number, middle: number, last: number, left: number, right: number
): number {
  const width = right - left;
  const scores = new Int32Array(width + 1);
  const crossings = new Int32Array(width + 1);
  for (let j = 1; j <= width; j++) scores[j] = -j;
  for (let i = first; i < last; i++) {
    let diagonal = scores[0] ?? 0;
    let diagonalCross = 0;
    scores[0] = first - i - 1;
    const a = script[i];
    for (let j = 1; j <= width; j++) {
      const above = scores[j] ?? 0;
      const aboveCross = crossings[j] ?? 0;
      const b = transcript[left + j - 1];
      const match = diagonal + (a && b ? scoreTokens(a, b) : MISMATCH);
      const up = above + GAP;
      const across = (scores[j - 1] ?? 0) + GAP;
      const best = Math.max(match, up, across);
      scores[j] = best;
      if (i + 1 === middle) crossings[j] = j;
      else if (i >= middle) crossings[j] = best === match ? diagonalCross : best === up ? aboveCross : crossings[j - 1] ?? 0;
      diagonal = above;
      diagonalCross = aboveCross;
    }
  }
  return left + (crossings[width] ?? 0);
}

export function alignTokenSequences(
  scriptTokens: readonly DualToken[],
  transcriptTokens: readonly DualToken[]
): readonly (number | null)[] {
  const result = new Array<number | null>(scriptTokens.length).fill(null);
  alignRange(scriptTokens, transcriptTokens, 0, scriptTokens.length, 0, transcriptTokens.length, result);
  return result;
}

function alignRange(
  scriptTokens: readonly DualToken[], transcriptTokens: readonly DualToken[],
  first: number, last: number, left: number, right: number, result: (number | null)[]
): void {
  while (last > first && right > left && scriptTokens[last - 1]?.norm === transcriptTokens[right - 1]?.norm) {
    result[--last] = --right;
  }
  const m = last - first;
  const n = right - left;
  if (!m || !n) return;
  if (m > 1 && m * n > 50_000) {
    const middle = first + Math.floor(m / 2);
    const cut = crossingColumn(scriptTokens, transcriptTokens, first, middle, last, left, right);
    alignRange(scriptTokens, transcriptTokens, first, middle, left, cut, result);
    alignRange(scriptTokens, transcriptTokens, middle, last, cut, right, result);
    return;
  }

  const cols = n + 1;
  let prevRow = new Int32Array(cols);
  let currRow = new Int32Array(cols);
  const trace = new Uint8Array((m + 1) * cols);

  for (let j = 1; j <= n; j++) {
    prevRow[j] = j * GAP;
    trace[j] = DIR_LEFT;
  }

  for (let i = 1; i <= m; i++) {
    currRow[0] = i * GAP;
    const rowOffset = i * cols;
    trace[rowOffset] = DIR_UP;
    const sTok = scriptTokens[first + i - 1];

    for (let j = 1; j <= n; j++) {
      const tTok = transcriptTokens[left + j - 1];
      const diag = (prevRow[j - 1] ?? 0) + (sTok && tTok ? scoreTokens(sTok, tTok) : MISMATCH);
      const up = (prevRow[j] ?? 0) + GAP;
      const across = (currRow[j - 1] ?? 0) + GAP;

      if (diag >= up && diag >= across) {
        currRow[j] = diag;
        trace[rowOffset + j] = DIR_DIAG;
      } else if (up >= across) {
        currRow[j] = up;
        trace[rowOffset + j] = DIR_UP;
      } else {
        currRow[j] = across;
        trace[rowOffset + j] = DIR_LEFT;
      }
    }

    const tmp = prevRow;
    prevRow = currRow;
    currRow = tmp;
  }

  let i = m;
  let j = n;
  while (i > 0 || j > 0) {
    const dir = trace[i * cols + j];
    if (i > 0 && j > 0 && dir === DIR_DIAG) {
      const sTok = scriptTokens[first + i - 1];
      const tTok = transcriptTokens[left + j - 1];
      if (sTok && tTok && scoreTokens(sTok, tTok) > 0) {
        result[first + i - 1] = left + j - 1;
      }
      i--;
      j--;
    } else if (i > 0 && (j === 0 || dir === DIR_UP)) {
      i--;
    } else {
      j--;
    }
  }

}
