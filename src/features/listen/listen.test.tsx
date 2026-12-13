import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { FlowHost } from '../../app/FlowHost';
import { runScenario } from '../../app/scenarios';
import { t } from '../../content/ru';
import { phraseById, phrases } from '../../data/phrases';
import { today } from '../../store/clock';
import { useFlow } from '../../store/flow';
import { useProto } from '../../store/proto';
import { useStudy } from '../../store/study';
import { PAUSE_FACTOR } from './ListenFlow';
import { listenMinutes, type ListenSource } from './sources';

const speech = vi.hoisted(() => ({
  speak: vi.fn(async (_t: string, _o: unknown) => ({ silent: false })),
  cancelSpeech: vi.fn(),
  estimateMs: (text: string) => 400 + 300 * [...text].length,
}));
const mic = vi.hoisted(() => ({ startMic: vi.fn() }));
const cue = vi.hoisted(() => ({ turnCue: vi.fn() }));
vi.mock('../../audio/speech', () => speech);
vi.mock('../../audio/cue', () => cue);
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
  cue.turnCue.mockReset();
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

test('vor und zurück springen und sprechen die Zielphrase, zurück ist auf der ersten gesperrt', async () => {
  await open();
  expect(screen.getByRole('button', { name: t.listen.prev }).hasAttribute('disabled')).toBe(true);
  click(t.listen.next);
  await flush();
  expect(spoken()[1]).not.toBe(spoken()[0]);
  click(t.listen.prev);
  await flush();
  expect(spoken()[2]).toBe(spoken()[0]);
});

test('«Ещё раз» spielt die aktuelle Phrase noch einmal', async () => {
  await open();
  click(t.listen.next);
  await flush();
  click(t.listen.again);
  await flush();
  expect(spoken()[2]).toBe(spoken()[1]);
  expect(screen.getByText(/^2 \/ \d+$/)).toBeTruthy();
});

test('«Следующая» auf der letzten Phrase beendet die Runde', async () => {
  await open();
  for (let i = 0; i < 30 && !screen.queryByText(t.listen.done); i++) {
    click(t.listen.next);
    await flush();
  }
  expect(screen.getByText(t.listen.done)).toBeTruthy();
});

test('Position: Zähler n / gesamt neben dem Balken, Kopf zeigt die Restzeit', async () => {
  await open();
  const total = Number(screen.getByRole('progressbar').getAttribute('aria-valuemax'));
  expect(screen.getByText(t.listen.position(1, total))).toBeTruthy();
  expect(screen.getByText(/ · ещё \d+ мин$/)).toBeTruthy();
  click(t.listen.next);
  await flush();
  expect(screen.getByText(t.listen.position(2, total))).toBeTruthy();
});

test('Ring zeigt die Phase, Wechsel zu «Sie sind dran» gibt ein Signal', async () => {
  let release: () => void = () => {};
  speech.speak.mockImplementationOnce(() => new Promise((r) => (release = () => r({ silent: false }))));
  await open();
  const ring = () => document.querySelector('[data-phase]')?.getAttribute('data-phase');
  expect(ring()).toBe('listen');
  expect(cue.turnCue).not.toHaveBeenCalled();
  release();
  await flush();
  expect(ring()).toBe('turn');
  expect(cue.turnCue).toHaveBeenCalledTimes(1);
  click(t.player.pause);
  expect(ring()).toBe('idle');
});

test('Tipp auf die Phrase zeigt Pinyin und Übersetzung, die Wahl bleibt für die nächste Phrase', async () => {
  await open();
  const phrase = () => screen.getByRole('button', { expanded: false });
  expect(screen.getByText(t.listen.revealHint)).toBeTruthy();
  expect(document.querySelectorAll('[data-veiled]').length).toBe(2);
  fireEvent.click(phrase());
  expect(screen.queryByText(t.listen.revealHint)).toBeNull();
  expect(document.querySelectorAll('[data-veiled]').length).toBe(0);
  click(t.listen.next);
  await flush();
  expect(document.querySelectorAll('[data-veiled]').length).toBe(0);
  fireEvent.click(screen.getByRole('button', { expanded: true }));
  expect(document.querySelectorAll('[data-veiled]').length).toBe(2);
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

// --- Quelle wählen (Spec 6.4) ---

const materialIds = ['num-total', 'num-cheaper', 'num-apples', 'num-change', 'num-time', 'num-date'];

async function openWith(source: ListenSource) {
  act(() => useFlow.getState().open({ kind: 'listen', source }));
  const r = render(<FlowHost />);
  await flush();
  return r;
}

async function playToEnd() {
  for (let i = 0; i < 40 && !screen.queryByText(t.listen.done); i++) {
    await advance(60_000);
    await flush();
  }
}

test('Standard: Quellenzeile zeigt die Auswahl des Tages, Meta mit Anzahl und Minuten', async () => {
  await open();
  expect(screen.getByRole('button', { name: t.listen.source(t.listen.today) })).toBeTruthy();
  expect(screen.getByText(/фраз.* · ещё \d+ мин/)).toBeTruthy();
});

test('Quelle Material: alle Phrasen in ihrer Reihenfolge, ohne Obergrenze', async () => {
  act(() => useStudy.setState({ learned: materialIds }));
  await openWith({ type: 'material', id: 'numbers' });
  expect(screen.getByRole('button', { name: t.listen.source('Конспект „Числа и деньги“') })).toBeTruthy();
  await playToEnd();
  expect(spoken()).toEqual(materialIds.map((id) => phraseById(id).hanzi));
  expect(screen.queryByText(t.listen.unpracticed)).toBeNull();
});

test('nie in einer Sitzung gesprochene Phrasen: ehrlicher Hinweis, aber keine Sperre', async () => {
  act(() => useStudy.setState({ learned: [] }));
  await openWith({ type: 'material', id: 'numbers' });
  expect(screen.getByText(t.listen.unpracticed)).toBeTruthy();
  expect(spoken()).toEqual([phraseById(materialIds[0]).hanzi]);
});

test('Quelle wechseln: Sheet listet Gruppen, Wahl bricht die Sprache ab und startet die neue Liste', async () => {
  await open();
  speech.cancelSpeech.mockClear();
  click(t.listen.source(t.listen.today));
  const sheet = screen.getByRole('dialog', { name: t.listen.pickTitle });
  expect(within(sheet).getByText(t.listen.course)).toBeTruthy();
  expect(within(sheet).getByText(t.listen.scenarios)).toBeTruthy();
  expect(within(sheet).getByText(t.listen.materials)).toBeTruthy();
  // Gesperrte Lektionen und Szenarien ohne Phrasen fehlen.
  expect(within(sheet).queryByText(/Урок 5 ·/)).toBeNull();
  expect(within(sheet).queryByText('У врача')).toBeNull();
  expect(within(sheet).getByRole('button', { name: new RegExp(t.listen.today) }).getAttribute('aria-current')).toBe('true');
  fireEvent.click(within(sheet).getByRole('button', { name: /В банке/ }));
  await flush();
  expect(screen.queryByRole('dialog', { name: t.listen.pickTitle })).toBeNull();
  expect(speech.cancelSpeech).toHaveBeenCalled();
  expect(screen.getByRole('button', { name: t.listen.source('В банке') })).toBeTruthy();
  expect(spoken().at(-1)).toBe(phraseById('bank-card').hanzi);
});

test('leere Auswahl des Tages: Quellenzeile bleibt, Hinweis auf andere Quellen', async () => {
  act(() => useStudy.setState({ review: {}, learned: [] }));
  await open();
  expect(screen.getByText(`${t.listen.emptyBody} ${t.listen.emptyPick}`)).toBeTruthy();
  click(t.listen.source(t.listen.today));
  fireEvent.click(within(screen.getByRole('dialog', { name: t.listen.pickTitle })).getByRole('button', { name: /Числа и деньги/ }));
  await flush();
  expect(spoken()).toEqual([phraseById(materialIds[0]).hanzi]);
});

test('ohne Netz: nur schon gesprochene Phrasen der Quelle, sonst ein Hinweis', async () => {
  act(() => {
    useProto.setState({ offline: true });
    useStudy.setState({ learned: [materialIds[2]] });
  });
  const first = await openWith({ type: 'material', id: 'numbers' });
  await playToEnd();
  expect(spoken()).toEqual([phraseById(materialIds[2]).hanzi]);
  act(() => useFlow.getState().close());
  first.unmount();
  act(() => useStudy.setState({ learned: [] }));
  speech.speak.mockClear();
  await openWith({ type: 'material', id: 'numbers' });
  expect(screen.getByText(t.listen.emptyOffline)).toBeTruthy();
  expect(speech.speak).not.toHaveBeenCalled();
  act(() => useProto.setState({ offline: false }));
});

test('listenMinutes: Sprechen plus Pause, aufgerundet, langsames Tempo dauert länger', () => {
  const one = ['我想办一张银行卡。']; // 8 Hanzi: 2800 ms gesprochen, 4200 ms Pause
  expect(listenMinutes(one, 'normal')).toBe(1);
  const many = Array(12).fill(one[0]);
  expect(listenMinutes(many, 'normal')).toBe(Math.ceil((12 * 2800 * 2.5) / 60_000));
  expect(listenMinutes(many, 'slow')).toBeGreaterThanOrEqual(listenMinutes(many, 'normal'));
  expect(listenMinutes(Array(60).fill(one[0]), 'slow')).toBeGreaterThan(listenMinutes(Array(60).fill(one[0]), 'normal'));
});
