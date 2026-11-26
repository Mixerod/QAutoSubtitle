import { describe, expect, it } from 'vitest';
import type { Word } from '../types';
import { alignTokenSequences } from './needleman';
import { stripDiacritics, tokenizeText } from './normalize';
import { wordAligner } from './wordAligner';

describe('align/normalize', () => {
  it('strips Vietnamese diacritics including đ/Đ', () => {
    expect(stripDiacritics('Xin chào Đà Nẵng')).toBe('Xin chao Da Nang');
  });

  it('normalizes Xin chào and xin chao to identical ascii tokens', () => {
    const a = tokenizeText('Xin chào!');
    const b = tokenizeText('xin chao');
    expect(a.map((t) => t.ascii)).toEqual(b.map((t) => t.ascii));
  });
});

describe('align/needleman', () => {
  it('keeps the rightmost repeated match on a long exact suffix', () => {
    const script = tokenizeText('xin '.repeat(5000));
    expect(alignTokenSequences(script, [...script, ...script.slice(0, 1)])).toEqual(
      script.map((_, i) => i + 1)
    );
  });

  it('aligns exact, partial, and mismatched lengths', () => {
    const script = tokenizeText('hello brave new world');
    const transcript = tokenizeText('hello new world');
    const matches = alignTokenSequences(script, transcript);
    expect(matches).toEqual([0, null, 1, 2]);
  });

  it('aligns when transcript has extra words', () => {
    const script = tokenizeText('first line');
    const transcript = tokenizeText('um first uh line ok');
    const matches = alignTokenSequences(script, transcript);
    expect(matches).toEqual([1, 3]);
  });
});

describe('align/wordAligner', () => {
  const words: readonly Word[] = [
    { text: 'Hello', start: 0.0, end: 0.5 },
    { text: 'world', start: 0.6, end: 1.0 },
    { text: 'xin', start: 2.0, end: 2.3 },
    { text: 'chao', start: 2.4, end: 2.8 },
  ];

  it('aligns multi-line script and reports full, partial, and none status', () => {
    const result = wordAligner.align({
      script: 'Hello world\nXin chào bạn\nCompletely missing',
      words,
    });
    expect(result.matchStatus).toEqual(['full', 'partial', 'none']);
    expect(result.cues[0]?.start).toBe(0.0);
    expect(result.cues[0]?.end).toBe(1.0);
    expect(result.cues[1]?.start).toBe(2.0);
    expect(result.cues[1]?.end).toBe(2.8);
    expect(result.cues[2]?.unmatched).toBe(true);
  });
});

it('preserves full-matrix traceback across recursive splits, accents and ties', () => {
  const vocabulary = ['da', 'đá', 'đa', 'test', 'đã'];
  const tokens = (size: number, seed: number) => {
    const words = Array.from({ length: size }, () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return vocabulary[seed % vocabulary.length];
    });
    return tokenizeText(words.join(' '));
  };
  for (const seed of [1, 2, 3, 4]) {
    const a = tokens(410, seed);
    const b = tokens(510, seed + 1);
    const score = (i: number, j: number) => a[i]?.norm === b[j]?.norm ? 2 : a[i]?.ascii === b[j]?.ascii ? 1 : -1;
    const matrix = Array.from({ length: a.length + 1 }, () => new Int32Array(b.length + 1));
    const cell = (i: number, j: number) => matrix[i]?.[j] ?? 0;
    for (const [i, row] of matrix.entries()) {
      for (let j = 0; j <= b.length; j++) {
        row[j] = i === 0 || j === 0 ? -i - j : Math.max(
          cell(i - 1, j - 1) + score(i - 1, j - 1), cell(i - 1, j) - 1, cell(i, j - 1) - 1
        );
      }
    }
    const expected = new Array<number | null>(a.length).fill(null);
    let i = a.length;
    let j = b.length;
    while (i > 0 && j > 0) {
      const best = cell(i, j);
      if (best === cell(i - 1, j - 1) + score(i - 1, j - 1)) {
        i--;
        j--;
        if (score(i, j) > 0) expected[i] = j;
      } else if (best === cell(i - 1, j) - 1) i--;
      else j--;
    }
    expect(alignTokenSequences(a, b)).toEqual(expected);
  }
});
