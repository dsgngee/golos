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

test('session, practice and completedDay are persisted', async () => {
  useStudy.getState().seedExperienced(today());
  useStudy.getState().startToday();
  useStudy.getState().startPractice([{ phraseId: 'x', kind: 'review' }]);
  useStudy.getState().completeItem(useStudy.getState().session!.queue[0].phraseId, 'work');
  const st = JSON.parse(localStorage.getItem('golos-v2-study')!).state;
  expect(st.session.done).toBe(1);
  expect(st.practice.queue).toHaveLength(1);
  useStudy.getState().endSession();
  expect(JSON.parse(localStorage.getItem('golos-v2-study')!).state.completedDay).toBe(today());
  await useStudy.persist.rehydrate();
  expect(useStudy.getState().completedDay).toBe(today());
  expect(useStudy.getState().practice).not.toBeNull();
});

function finishAll() {
  useStudy.getState().startToday();
  useStudy.getState().session!.queue.forEach((q) => useStudy.getState().completeItem(q.phraseId, 'good'));
}

test('endSession after finishing keeps done; extra allowed', () => {
  useStudy.getState().seedExperienced(today());
  finishAll();
  useStudy.getState().endSession();
  expect(status().kind).toBe('done');
  useStudy.getState().startToday();
  expect(useStudy.getState().session).toBeNull();
  expect(status().kind).toBe('done');
  useStudy.getState().startToday(true);
  expect(status()).toMatchObject({ kind: 'fresh', newCount: 5, reviewCount: 0 });
  useStudy.getState().completeItem(useStudy.getState().session!.queue[0].phraseId, 'good');
  expect(status().kind).toBe('inProgress');
});

test('a finished day session without endSession: start keeps it, extra replaces it', () => {
  useStudy.getState().seedExperienced(today());
  finishAll();
  const finished = useStudy.getState().session;
  useStudy.getState().startToday();
  expect(useStudy.getState().session).toBe(finished);
  useStudy.getState().startToday(true);
  expect(useStudy.getState().session).toMatchObject({ done: 0, extra: true });
  expect(status()).toMatchObject({ kind: 'fresh', newCount: 5, reviewCount: 0 });
});

test('practice is a separate slot', () => {
  useStudy.getState().seedExperienced(today());
  useStudy.getState().startToday();
  const q = useStudy.getState().session!.queue;
  for (let i = 0; i < 3; i++) useStudy.getState().completeItem(q[i].phraseId, 'good');
  useStudy.getState().startPractice([{ phraseId: q[5].phraseId, kind: 'review' }]);
  useStudy.getState().completeItem(q[5].phraseId, 'good', 'practice');
  expect(status()).toMatchObject({ kind: 'inProgress', done: 3, total: 10 });
  expect(useStudy.getState().practice!.done).toBe(1);
  useStudy.getState().endSession('practice');
  expect(useStudy.getState().practice).toBeNull();
  expect(useStudy.getState().session!.done).toBe(3);
  expect(useStudy.getState().completedDay).toBeNull();
});

test('lessonIndex advances, done is capped, extraAvailable', () => {
  useStudy.getState().seedExperienced(today());
  expect(status().extraAvailable).toBe(true);
  finishAll();
  expect(useStudy.getState().lessonIndex).toBe(4);
  useStudy.getState().completeItem(useStudy.getState().session!.queue[0].phraseId, 'good');
  expect(useStudy.getState().session!.done).toBe(10);
  for (let i = 0; i < 2; i++) {
    useStudy.getState().endSession();
    useStudy.getState().startToday(true);
    useStudy.getState().session!.queue.forEach((q) => useStudy.getState().completeItem(q.phraseId, 'good'));
  }
  expect(useStudy.getState().lessonIndex).toBe(4);
  expect(status().extraAvailable).toBe(false);
});

test('seedExperienced clears practice and completedDay', () => {
  useStudy.setState({ practice: { day: today(), queue: [], done: 0, extra: false }, completedDay: today() });
  useStudy.getState().seedExperienced(today());
  expect(useStudy.getState().practice).toBeNull();
  expect(useStudy.getState().completedDay).toBeNull();
});
