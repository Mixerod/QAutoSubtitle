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

export function alignTokenSequences(
  scriptTokens: readonly DualToken[],
  transcriptTokens: readonly DualToken[]
): readonly (number | null)[] {
  const m = scriptTokens.length;
  const n = transcriptTokens.length;
  if (m === 0) return [];
  if (n === 0) return new Array<number | null>(m).fill(null);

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
    const sTok = scriptTokens[i - 1];

    for (let j = 1; j <= n; j++) {
      const tTok = transcriptTokens[j - 1];
      const diag = (prevRow[j - 1] ?? 0) + (sTok && tTok ? scoreTokens(sTok, tTok) : MISMATCH);
      const up = (prevRow[j] ?? 0) + GAP;
      const left = (currRow[j - 1] ?? 0) + GAP;

      if (diag >= up && diag >= left) {
        currRow[j] = diag;
        trace[rowOffset + j] = DIR_DIAG;
      } else if (up >= left) {
        currRow[j] = up;
        trace[rowOffset + j] = DIR_UP;
      } else {
        currRow[j] = left;
        trace[rowOffset + j] = DIR_LEFT;
      }
    }

    const tmp = prevRow;
    prevRow = currRow;
    currRow = tmp;
  }

  const result = new Array<number | null>(m).fill(null);
  let i = m;
  let j = n;
  while (i > 0 || j > 0) {
    const dir = trace[i * cols + j];
    if (i > 0 && j > 0 && dir === DIR_DIAG) {
      const sTok = scriptTokens[i - 1];
      const tTok = transcriptTokens[j - 1];
      if (sTok && tTok && scoreTokens(sTok, tTok) > 0) {
        result[i - 1] = j - 1;
      }
      i--;
      j--;
    } else if (i > 0 && (j === 0 || dir === DIR_UP)) {
      i--;
    } else {
      j--;
    }
  }

  return result;
}
