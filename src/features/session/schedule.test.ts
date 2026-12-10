import { courses } from '../../data/courses';
import { dueIds, composeToday, nextReview, type ReviewState } from './schedule';

const T = '2026-12-10';
const course = courses.hsk;
const l1 = course.lessons[0].phraseIds;

function dueReview(ids: string[]): Record<string, ReviewState> {
  return Object.fromEntries(ids.map((id) => [id, { stage: 1, due: T }]));
}

test('nextReview intervals', () => {
  expect(nextReview(undefined, 'good', T)).toEqual({ stage: 0, due: '2026-12-11' });
  expect(nextReview({ stage: 0, due: T }, 'good', T)).toEqual({ stage: 1, due: '2026-12-13' });
  expect(nextReview({ stage: 5, due: T }, 'good', T)).toEqual({ stage: 5, due: '2027-03-10' });
  expect(nextReview({ stage: 3, due: T }, 'work', T)).toEqual({ stage: 0, due: '2026-12-11' });
});

test('dueIds includes overdue, sorted by due then id', () => {
  const r = { b: { stage: 0, due: '2026-12-08' }, a: { stage: 0, due: '2026-12-08' }, c: { stage: 0, due: '2026-12-01' }, d: { stage: 0, due: '2026-12-11' } };
  expect(dueIds(r, T)).toEqual(['c', 'a', 'b']);
});

test('composeToday: reviews first, then 6 new', () => {
  const ids = l1.slice(0, 4);
  const q = composeToday({ review: dueReview(ids), learned: ids, course, lessonIndex: 1, today: T, offline: false });
  expect(q.map((i) => i.kind)).toEqual(['review', 'review', 'review', 'review', 'new', 'new', 'new', 'new', 'new', 'new']);
});

test('composeToday: offline, extra, exhausted', () => {
  const ids = l1.slice(0, 4);
  const review = dueReview(ids);
  const off = composeToday({ review, learned: ids, course, lessonIndex: 1, today: T, offline: true });
  expect(off.every((i) => i.kind === 'review')).toBe(true);
  const ex = composeToday({ review, learned: ids, course, lessonIndex: 1, today: T, offline: false, extra: true });
  expect(ex).toHaveLength(5);
  expect(ex.every((i) => i.kind === 'new')).toBe(true);
  const all = course.lessons.flatMap((l) => l.phraseIds);
  const none = composeToday({ review, learned: all, course, lessonIndex: 0, today: T, offline: false });
  expect(none.map((i) => i.kind)).toEqual(['review', 'review', 'review', 'review']);
});
