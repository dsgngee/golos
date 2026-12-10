import {
  FORMS,
  countLabel,
  formatClock,
  formatDay,
  formatDue,
  formatDurationHuman,
  formatEstimate,
  formatRate,
  formatRemaining,
  formatSince,
  formatWeekdayDate,
  normalizeSearch,
  plural,
} from './format';

test.each([
  [0, 'фраз'],
  [1, 'фраза'],
  [2, 'фразы'],
  [5, 'фраз'],
  [11, 'фраз'],
  [12, 'фраз'],
  [14, 'фраз'],
  [21, 'фраза'],
  [22, 'фразы'],
  [25, 'фраз'],
  [111, 'фраз'],
])('plural %i', (n, f) => expect(plural(n, FORMS.phrase)).toBe(f));

test('countLabel', () => {
  expect(countLabel(24, FORMS.phrase)).toBe('24 фразы');
  expect(countLabel(4, FORMS.repetition)).toBe('4 повторения');
  expect(countLabel(14, FORMS.attempt)).toBe('14 попыток');
  expect(countLabel(1, FORMS.day)).toBe('1 день');
});

test.each([
  [0, 'сегодня'],
  [1, 'завтра'],
  [3, 'через 3 дня'],
  [7, 'через неделю'],
  [14, 'через 2 недели'],
  [30, 'через месяц'],
  [90, 'через 3 месяца'],
  [5, 'через 5 дней'],
  [21, 'через 21 день'],
])('formatDue %i', (n, s) => expect(formatDue(n)).toBe(s));

test('formatWeekdayDate', () => {
  expect(formatWeekdayDate(new Date(2026, 11, 10))).toBe('чт, 10 дек');
  expect(formatWeekdayDate(new Date(2026, 4, 3))).toBe('вс, 3 мая');
});

test('formatClock', () => {
  expect(formatClock(761)).toBe('12:41');
  expect(formatClock(1100)).toBe('18:20');
  expect(formatClock(432)).toBe('07:12');
  expect(formatClock(15125)).toBe('4:12:05');
  expect(formatClock(59.9)).toBe('00:59');
  expect(formatClock(-3)).toBe('00:00');
});

test('formatRemaining', () => expect(formatRemaining(339)).toBe('−05:39'));

test('formatDurationHuman', () => {
  expect(formatDurationHuman(15125)).toBe('4 ч 12 мин');
  expect(formatDurationHuman(1120)).toBe('18 мин');
  expect(formatDurationHuman(30)).toBe('1 мин');
  expect(formatDurationHuman(3600)).toBe('1 ч');
});

test('formatEstimate', () => expect(formatEstimate(1080)).toBe('≈ 18 мин'));

test('formatRate', () => {
  expect([0.75, 1, 1.25, 1.5, 2].map(formatRate)).toEqual(['0,75×', '1×', '1,25×', '1,5×', '2×']);
});

test('formatDay', () => {
  const now = new Date('2026-10-22T12:00:00');
  expect(formatDay(new Date('2026-10-22T08:00:00'), now)).toBe('сегодня');
  expect(formatDay(new Date('2026-10-21T08:00:00'), now)).toBe('вчера');
  expect(formatDay(new Date('2026-10-05T08:00:00'), now)).toBe('5 октября');
});

test('normalizeSearch', () => expect(normalizeSearch('  ЁЖИК   и звёзды ')).toBe('ежик и звезды'));

test('formatSince: grammatisch für heute, gestern und Datum', () => {
  const now = new Date('2026-12-10T12:00:00');
  expect(formatSince('2026-12-10', now)).toBe('с сегодняшнего дня');
  expect(formatSince('2026-12-09', now)).toBe('со вчерашнего дня');
  expect(formatSince('2026-12-08', now)).toBe('с 8 декабря');
});
