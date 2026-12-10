import type { Tone } from '../data/types';

/** Combining tone marks after NFD normalization: macron, acute, caron, grave. */
const MARKS: Record<string, Tone> = {
  '̄': 1,
  '́': 2,
  '̌': 3,
  '̀': 4,
};

/** Reads the tone from the tone mark of a pinyin syllable; no mark = 5 (neutral). */
export function toneOf(py: string): Tone {
  for (const ch of py.normalize('NFD')) {
    const tone = MARKS[ch];
    if (tone) return tone;
  }
  return 5;
}

const HAN = /^\p{Script=Han}$/u;

export function isCjk(ch: string): boolean {
  return HAN.test(ch);
}

/** Counts CJK characters only, punctuation excluded. */
export function hanziCount(s: string): number {
  let n = 0;
  for (const ch of s) if (isCjk(ch)) n += 1;
  return n;
}
