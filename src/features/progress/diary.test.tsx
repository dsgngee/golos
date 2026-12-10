import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import { runScenario } from '../../app/scenarios';
import { diarySeed } from '../../data/progress';
import { addDays, today } from '../../store/clock';
import { useClips, type Clip } from '../../store/clips';
import { useUi } from '../../store/ui';
import { Diary, diaryEntries } from './Diary';
import { ProgressScreen } from './ProgressScreen';

const mocks = vi.hoisted(() => ({ playClip: vi.fn(() => Promise.resolve()) }));
vi.mock('../../audio/playClip', () => ({ playClip: mocks.playClip }));

beforeEach(() => {
  runScenario('reset');
  useUi.setState({ progressSegment: 'diary' });
  mocks.playClip.mockClear();
});

const clip = (id: string, phraseId: string, day: string, at: number): Clip => ({ id, phraseId, url: `blob:${id}`, durationMs: 1000, day, at });
const T = '2026-12-10';

test('Seed mit daysAgoLast 1 landet in der Gruppe von gestern', () => {
  const groups = diaryEntries({ seed: diarySeed, seedCleared: false, clips: [], today: T });
  const g = groups.find((x) => x.day === addDays(T, -1));
  expect(g).toBeTruthy();
  expect(g!.items.every((i) => i.sample && !i.first)).toBe(true);
  expect(groups.map((x) => x.day)).toEqual([...groups.map((x) => x.day)].sort().reverse());
});

test('echter Clip ersetzt den Seed-Eintrag derselben Phrase', () => {
  const c = clip('a', 'ask-slow', T, 1);
  const groups = diaryEntries({ seed: diarySeed, seedCleared: false, clips: [c], today: T });
  const all = groups.flatMap((g) => g.items.filter((i) => i.phraseId === 'ask-slow'));
  expect(all).toHaveLength(1);
  expect(all[0]).toMatchObject({ sample: false, first: c, firstDay: T });
  expect(all[0].last).toBeUndefined();
  expect(groups[0].day).toBe(T);
});

test('zwei Clips ergeben erste und letzte Aufnahme', () => {
  const a = clip('a', 'ask-slow', addDays(T, -2), 1);
  const b = clip('b', 'ask-slow', T, 5);
  const [g] = diaryEntries({ seed: [], seedCleared: true, clips: [b, a], today: T });
  expect(g.day).toBe(T);
  expect(g.items[0]).toMatchObject({ first: a, last: b, firstDay: addDays(T, -2) });
});

test('Dialog-Clips und unbekannte Phrasen werden ignoriert', () => {
  const groups = diaryEntries({ seed: [{ phraseId: 'nope', daysAgoFirst: 2, daysAgoLast: 1 }], seedCleared: false, clips: [clip('d', 'dialog:bank:0', T, 1), clip('x', 'zzz', T, 2)], today: T });
  expect(groups).toEqual([]);
});

test('seedCleared ohne Clips ergibt nichts', () => {
  expect(diaryEntries({ seed: diarySeed, seedCleared: true, clips: [], today: T })).toEqual([]);
});

test('nach dem Neuladen fehlen die Clips: Eintrag fällt auf den Seed zurück', () => {
  const groups = diaryEntries({ seed: diarySeed, seedCleared: false, clips: [], today: T });
  expect(groups.flatMap((g) => g.items).length).toBe(diarySeed.length);
});

test('UI nach dataDeleted zeigt den Leerzustand', () => {
  runScenario('dataDeleted');
  render(<ProgressScreen />);
  expect(screen.getByText('Дневник пуст')).toBeTruthy();
});

test('UI: Beispiel-Zeile spielt simuliert, echte Zeile spielt den Clip', () => {
  runScenario('ready');
  act(() => void useClips.getState().add({ phraseId: 'ask-slow', url: 'blob:real', durationMs: 1, day: today(), at: 1 }));
  render(<Diary />);
  expect(screen.getAllByText('пример').length).toBeGreaterThan(0);
  fireEvent.click(screen.getByRole('button', { name: /Первая запись: 请说慢一点/ }));
  expect(mocks.playClip).toHaveBeenCalledWith('blob:real');
  mocks.playClip.mockClear();
  fireEvent.click(screen.getByRole('button', { name: /Первая запись: 你好/ }));
  expect(mocks.playClip).not.toHaveBeenCalled();
});
