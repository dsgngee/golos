import { useClock, today, addDays } from './clock';
import { useStudy, todayStatus, isMissedDay } from './study';

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 10, 12, 0, 0));
  useClock.getState().reset();
  useStudy.getState().reset();
});
afterEach(() => vi.useRealTimers());

const status = () => todayStatus(useStudy.getState(), today());

test('seedExperienced gives 6 new, 4 reviews', () => {
  useStudy.getState().seedExperienced(today());
  expect(status()).toMatchObject({ kind: 'fresh', newCount: 6, reviewCount: 4, total: 10, done: 0 });
  const s = useStudy.getState();
  expect(s.learned).toHaveLength(12);
  expect(s.lessonIndex).toBe(3);
  expect(s.lastActiveDay).toBe(addDays(today(), -1));
});

test('full day then next day', () => {
  useStudy.getState().seedExperienced(today());
  useStudy.getState().startToday();
  const queue = useStudy.getState().session!.queue;
  queue.forEach((q) => useStudy.getState().completeItem(q.phraseId, 'good'));
  const st = status();
  expect(st.kind).toBe('done');
  const dues = Object.values(useStudy.getState().review).map((r) => r.due).filter((d) => d > today()).sort();
  expect(st.nextDue).toBe(dues[0]);
  useClock.getState().nextDay();
  const s = useStudy.getState();
  const fresh = todayStatus(s, today());
  expect(fresh.kind).toBe('fresh');
  const newIds = queue.filter((q) => q.kind === 'new').map((q) => q.phraseId);
  newIds.forEach((id) => expect(s.review[id].due).toBe(today()));
  expect(fresh.reviewCount).toBeGreaterThanOrEqual(6);
});

test('isMissedDay', () => {
  useStudy.getState().seedExperienced(today());
  useStudy.getState().startToday();
  useStudy.getState().completeItem(useStudy.getState().session!.queue[0].phraseId, 'good');
  expect(isMissedDay(useStudy.getState(), today())).toBe(false);
  for (let i = 0; i < 3; i++) useClock.getState().nextDay();
  expect(isMissedDay(useStudy.getState(), today())).toBe(true);
  useStudy.getState().startToday();
  useStudy.getState().completeItem(useStudy.getState().session!.queue[0].phraseId, 'good');
  expect(isMissedDay(useStudy.getState(), today())).toBe(false);
});

test('startToday twice keeps the session', () => {
  useStudy.getState().seedExperienced(today());
  useStudy.getState().startToday();
  const a = useStudy.getState().session;
  useStudy.getState().completeItem(a!.queue[0].phraseId, 'good');
  useStudy.getState().startToday();
  expect(useStudy.getState().session!.done).toBe(1);
});

test('empty queue creates no session', () => {
  useStudy.getState().seedExperienced(today());
  useStudy.setState({ review: {}, learned: [], lessonIndex: 99 });
  useStudy.getState().startToday();
  expect(useStudy.getState().session).toBeNull();
  expect(status().kind).toBe('done');
});

test('session survives rehydrate', async () => {
  useStudy.getState().seedExperienced(today());
  useStudy.getState().startToday();
  useStudy.getState().completeItem(useStudy.getState().session!.queue[0].phraseId, 'work');
  const before = useStudy.getState().session;
  await useStudy.persist.rehydrate();
  expect(useStudy.getState().session).toEqual(before);
});
