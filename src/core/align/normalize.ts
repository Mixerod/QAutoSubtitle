export interface DualToken {
  readonly norm: string;
  readonly ascii: string;
}

const COMBINING_RE = /[\u0300-\u036f]/g;
const PUNCT_RE = /[^\p{L}\p{N}\s]/gu;

export function stripDiacritics(input: string): string {
  return input
    .normalize('NFD')
    .replace(COMBINING_RE, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
}

export function normalizeText(input: string): string {
  return input
    .normalize('NFC')
    .toLowerCase()
    .replace(PUNCT_RE, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokenizeText(input: string): readonly DualToken[] {
  const normalized = normalizeText(input);
  if (normalized.length === 0) return [];
  return normalized.split(' ').map((word) => ({
    norm: word,
    ascii: stripDiacritics(word),
  }));
}
