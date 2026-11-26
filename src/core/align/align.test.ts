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
