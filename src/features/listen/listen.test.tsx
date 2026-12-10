import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { FlowHost } from '../../app/FlowHost';
import { runScenario } from '../../app/scenarios';
import { t } from '../../content/ru';
import { phraseById, phrases } from '../../data/phrases';
import { today } from '../../store/clock';
import { useFlow } from '../../store/flow';
import { useStudy } from '../../store/study';
import { PAUSE_FACTOR } from './ListenFlow';

const speech = vi.hoisted(() => ({
  speak: vi.fn(async (_t: string, _o: unknown) => ({ silent: false })),
  cancelSpeech: vi.fn(),
  estimateMs: (text: string) => 400 + 300 * [...text].length,
}));
const mic = vi.hoisted(() => ({ startMic: vi.fn() }));
vi.mock('../../audio/speech', () => speech);
vi.mock('../../audio/mic', () => ({ startMic: mic.startMic, SILENCE_PEAK: 0.04 }));

const flush = () => act(async () => {});
const advance = (ms: number) =>
  act(async () => {
    vi.advanceTimersByTime(ms);
  });
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

beforeEach(() => {
  vi.useFakeTimers();
  runScenario('ready');
  speech.speak.mockReset();
  speech.speak.mockImplementation(async () => ({ silent: false }));
  speech.cancelSpeech.mockReset();
  mic.startMic.mockReset();
});
afterEach(() => {
  act(() => useFlow.getState().close());
  vi.useRealTimers();
});

async function open() {
  act(() => useFlow.getState().open({ kind: 'listen' }));
  const r = render(<FlowHost />);
  await flush();
  return r;
}
const spoken = () => speech.speak.mock.calls.map((c) => c[0]);

test('Start: erste Phrase wird gesprochen, danach der Hinweis zum Nachsprechen', async () => {
  await open();
  expect(spoken().length).toBe(1);
  expect(screen.getByText(t.listen.repeat)).toBeTruthy();
  expect(screen.getByRole('dialog').querySelector('[data-theme="night"]')).toBeTruthy();
});

test('nach 1,5 x estimateMs folgt die zweite Phrase', async () => {
  await open();
  const first = spoken()[0];
  await advance(PAUSE_FACTOR * speech.estimateMs(first) - 1);
  expect(speech.speak).toHaveBeenCalledTimes(1);
  await advance(2);
  await flush();
  expect(speech.speak).toHaveBeenCalledTimes(2);
  expect(spoken()[1]).not.toBe(first);
});

test('Pause stoppt das Weiterschalten und bricht die Sprache ab', async () => {
  await open();
  click(t.player.pause);
  expect(speech.cancelSpeech).toHaveBeenCalled();
  await advance(60_000);
  expect(speech.speak).toHaveBeenCalledTimes(1);
  click(t.player.play);
  await flush();
  expect(speech.speak).toHaveBeenCalledTimes(2);
  expect(spoken()[1]).toBe(spoken()[0]);
});

test('Pause während speak: spätes Auflösen schaltet nicht weiter', async () => {
  let release: () => void = () => {};
  speech.speak.mockImplementationOnce(() => new Promise((r) => (release = () => r({ silent: false }))));
  await open();
  click(t.player.pause);
  release();
  await flush();
  await advance(60_000);
  expect(speech.speak).toHaveBeenCalledTimes(1);
});

test('+1 und −1 springen und sprechen die Zielphrase', async () => {
  await open();
  click(t.listen.next);
  await flush();
  expect(spoken()[1]).not.toBe(spoken()[0]);
  click(t.listen.prev);
  await flush();
  expect(spoken()[2]).toBe(spoken()[0]);
  click(t.listen.prev); // an der Grenze geklemmt
  await flush();
  expect(spoken()[3]).toBe(spoken()[0]);
});

test('Ende: Abschlusstext und «Готово» schließt', async () => {
  await open();
  for (let i = 0; i < 20 && !screen.queryByText(t.listen.done); i++) {
    await advance(60_000);
    await flush();
  }
  expect(screen.getByText(t.listen.done)).toBeTruthy();
  click(t.listen.finish);
  expect(useFlow.getState().flow).toBeNull();
});

test('Phrasenliste: fällige zuerst, dann zuletzt gelernte, höchstens 12, ohne Duplikate', async () => {
  const all = phrases.map((p) => p.id);
  const day = today();
  act(() =>
    useStudy.setState({
      review: { [all[3]]: { stage: 1, due: day }, [all[4]]: { stage: 1, due: '2999-01-01' } },
      learned: all.slice(0, 20),
    }),
  );
  await open();
  for (let i = 0; i < 30 && !screen.queryByText(t.listen.done); i++) {
    await advance(60_000);
    await flush();
  }
  const expected = [all[3], ...all.slice(0, 20).reverse().filter((id) => id !== all[3])].slice(0, 12);
  expect(spoken()).toEqual(expected.map((id) => phraseById(id).hanzi));
});

test('leere Liste: Hinweis mit Schließen, kein Sprechen', async () => {
  act(() => useStudy.getState().reset());
  await open();
  expect(screen.getByText(t.listen.emptyTitle)).toBeTruthy();
  expect(speech.speak).not.toHaveBeenCalled();
});

test('kein Mikrofon-Aufruf, Abbau bricht die Sprache ab', async () => {
  const r = await open();
  await advance(10_000);
  r.unmount();
  expect(speech.cancelSpeech).toHaveBeenCalled();
  expect(mic.startMic).not.toHaveBeenCalled();
});
