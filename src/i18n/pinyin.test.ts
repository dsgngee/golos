import { hanziCount, isCjk, toneOf } from './pinyin';

test.each([
  ['háng', 2],
  ['kǎ', 3],
  ['de', 5],
  ['lǜ', 4],
  ['nǚ', 3],
  ['zhāng', 1],
  ['lü', 5],
  ['yí', 2],
])('toneOf %s', (py, tone) => expect(toneOf(py)).toBe(tone));

test('isCjk', () => {
  expect(isCjk('我')).toBe(true);
  expect(isCjk('，')).toBe(false);
  expect(isCjk('…')).toBe(false);
  expect(isCjk('a')).toBe(false);
});

test('hanziCount', () => {
  // The brief says 3, but 你·好·我·叫 are 4 Hanzi; punctuation (，…) is not counted.
  expect(hanziCount('你好，我叫…')).toBe(4);
  expect(hanziCount('你好，')).toBe(2);
  expect(hanziCount('好的，请出示您的护照。')).toBe(9);
  expect(hanziCount('')).toBe(0);
});
