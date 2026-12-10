import { addDays, diffDays, today, useClock } from './clock';

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 10, 12, 0, 0));
  useClock.getState().reset();
});
afterEach(() => vi.useRealTimers());

test('nextDay shifts today', () => {
  expect(today()).toBe('2026-12-10');
  useClock.getState().nextDay();
  useClock.getState().nextDay();
  expect(today()).toBe('2026-12-12');
});

test('date math', () => {
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  expect(addDays('2026-12-10', -1)).toBe('2026-12-09');
  expect(diffDays('2026-12-12', '2026-12-10')).toBe(2);
  expect(diffDays('2026-12-10', '2026-12-12')).toBe(-2);
});
