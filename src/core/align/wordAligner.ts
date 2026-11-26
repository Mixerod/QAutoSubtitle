import { AppError } from '../errors';
import type { Cue } from '../types';
import type { AlignInput, AlignResult, Aligner } from './aligner';
import { alignTokenSequences } from './needleman';
import { tokenizeText, type DualToken } from './normalize';

export const wordAligner: Aligner = {
  id: 'word-needleman-v1',
  align(input: AlignInput): AlignResult {
    if (input.words.length === 0) {
      throw new AppError('ALIGN_NO_WORDS', 'Không có từ nào để căn');
    }

    const lines = input.script
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    if (lines.length === 0) {
      return { cues: [], matchStatus: [] };
    }

    const lineRanges: { startIdx: number; endIdx: number; text: string }[] = [];
    const scriptTokens: DualToken[] = [];
    for (const line of lines) {
      const tokens = tokenizeText(line);
      const startIdx = scriptTokens.length;
      for (const t of tokens) scriptTokens.push(t);
      lineRanges.push({ startIdx, endIdx: scriptTokens.length, text: line });
    }

    const wordTokens: DualToken[] = [];
    const wordIndices: number[] = [];
    for (let wi = 0; wi < input.words.length; wi++) {
      const w = input.words[wi];
      if (!w) continue;
      const tokens = tokenizeText(w.text);
      for (const t of tokens) {
        wordTokens.push(t);
        wordIndices.push(wi);
      }
    }

    const aligned = alignTokenSequences(scriptTokens, wordTokens);

    const cues: Cue[] = [];
    const matchStatus: ('full' | 'partial' | 'none')[] = [];
    let lastEnd = 0;

    for (let li = 0; li < lineRanges.length; li++) {
      const range = lineRanges[li];
      if (!range) continue;
      const tokenCount = range.endIdx - range.startIdx;
      let matchedCount = 0;
      let firstWordIdx: number | null = null;
      let lastWordIdx: number | null = null;

      for (let ti = range.startIdx; ti < range.endIdx; ti++) {
        const wtIdx = aligned[ti];
        if (wtIdx !== null && wtIdx !== undefined) {
          matchedCount++;
          const origWordIdx = wordIndices[wtIdx];
          if (origWordIdx !== undefined) {
            if (firstWordIdx === null || origWordIdx < firstWordIdx) firstWordIdx = origWordIdx;
            if (lastWordIdx === null || origWordIdx > lastWordIdx) lastWordIdx = origWordIdx;
          }
        }
      }

      const firstWord = firstWordIdx !== null ? input.words[firstWordIdx] : undefined;
      const lastWord = lastWordIdx !== null ? input.words[lastWordIdx] : undefined;

      if (firstWord && lastWord) {
        const start = Math.max(0, firstWord.start);
        const end = Math.max(start + 0.2, lastWord.end);
        lastEnd = end;
        cues.push({
          id: `align-${li + 1}`,
          start,
          end,
          text: range.text,
        });
        matchStatus.push(matchedCount === tokenCount && tokenCount > 0 ? 'full' : 'partial');
      } else {
        const start = lastEnd;
        const end = start + 1;
        lastEnd = end;
        cues.push({
          id: `align-${li + 1}`,
          start,
          end,
          text: range.text,
          unmatched: true,
        });
        matchStatus.push('none');
      }
    }

    return { cues, matchStatus };
  },
};
