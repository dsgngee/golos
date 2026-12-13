import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { FlowHost } from '../../app/FlowHost';
import { runScenario } from '../../app/scenarios';
import { t } from '../../content/ru';
import { phraseById } from '../../data/phrases';
import { useClips } from '../../store/clips';
import { today } from '../../store/clock';
import { useFlow, type SessionSource } from '../../store/flow';
import { useStudy } from '../../store/study';
import { useVoice } from '../../store/voice';
import { TodayScreen } from '../today/TodayScreen';
import { slowText } from './CorrectionPanel';
import { CORRECTION_TRIES } from './machine';
import { useSessionItem } from './sessionItem';

const speech = vi.hoisted(() => ({ speak: vi.fn(async () => ({ silent: false })), cancelSpeech: vi.fn() }));
const mic = vi.hoisted(() => ({ startMic: vi.fn() }));
const clip = vi.hoisted(() => ({ playClip: vi.fn(async (_url: string) => {}) }));
vi.mock('../../audio/speech', () => ({ speak: speech.speak, cancelSpeech: speech.cancelSpeech }));
vi.mock('../../audio/mic', () => ({ startMic: mic.startMic, SILENCE_PEAK: 0.04 }));
vi.mock('../../audio/playClip', () => ({ playClip: clip.playClip }));

let urlNo = 0;
function micSession(peak = 0.5) {
  return {
    level: () => 0.1,
    stop: vi.fn(async () => ({ url: `blob:test-${++urlNo}`, durationMs: 2000, peak })),
    cancel: vi.fn(),
  };
}
const denied = () => Object.assign(new Error('denied'), { name: 'denied' });

const btn = (name: string | RegExp) => screen.getByRole('button', { name });
const click = (name: string | RegExp) => fireEvent.click(btn(name));
const flush = () => act(async () => {});
const advance = (ms: number) =>
  act(async () => {
    vi.advanceTimersByTime(ms);
  });

function open(source: SessionSource = { type: 'today' }) {
  act(() => useFlow.getState().open({ kind: 'session', source }));
  return render(<FlowHost />);
}

/** Tipp auf einen Knopf der Leiste; vorher die Sperre gegen Doppeltippen des Mittelknopfs abwarten. */
async function tap(name: string | RegExp) {
  await advance(500);
  click(name);
  await flush();
}

/** Eine Aufnahme mit dem gemockten Mikrofon: starten (Mikrofon oder «Ещё раз»), stoppen, Verarbeitungspause abwarten. */
async function record(start: string = t.session.record) {
  await tap(start);
  await tap(t.session.stop);
  await advance(600);
}

/** Verdeckte Teile stehen unscharf im DOM; lesbar ist nur der Rest. */
function readableText() {
  const copy = document.body.cloneNode(true) as HTMLElement;
  copy.querySelectorAll('[data-veiled]').forEach((el) => el.remove());
  return copy.textContent ?? '';
}

const stepLabel = (n: number, step: keyof typeof t.session.steps) => t.session.stepLabel(n, t.session.steps[step]);

beforeEach(() => {
  vi.useFakeTimers();
  runScenario('ready');
  useSessionItem.getState().reset();
  speech.speak.mockReset();
  speech.speak.mockImplementation(async () => ({ silent: false }));
  mic.startMic.mockReset();
  mic.startMic.mockImplementation(async () => micSession());
  clip.playClip.mockClear();
});
afterEach(() => {
  vi.useRealTimers();
});

test('opening after «ready»: head «Фраза 1 / 10», bar with clone, microphone and «Я»', async () => {
  open();
  await flush();
  expect(screen.getByText(t.session.phraseOf(1, 10))).toBeInTheDocument();
  expect(screen.getByText(stepLabel(1, 'context'))).toBeInTheDocument();
  expect(btn(t.session.clone)).toBeVisible();
  // Der Mittelknopf ist hier «Дальше»; das Mikrofon erscheint erst, wenn gesprochen werden soll.
  expect(btn(t.session.next)).toBeVisible();
  expect(screen.queryByRole('button', { name: t.session.record })).toBeNull();
  expect(btn(t.session.me)).toBeDisabled();
});

test('review at «speak»: no pinyin or hanzi in the DOM, the Russian cue is visible', async () => {
  open();
  await flush();
  const item = useStudy.getState().session!.queue[0];
  expect(item.kind).toBe('review');
  const p = phraseById(item.phraseId);
  await tap(t.session.next);
  expect(screen.getByText(stepLabel(2, 'speak'))).toBeInTheDocument();
  // Der russische Satz steht offen als erste Zeile der Karte; die Situation bleibt darüber.
  expect(screen.getByText(p.ru).closest('[data-veiled]')).toBeNull();
  expect(screen.getByText(p.situation)).toBeInTheDocument();
  // Hanzi und Pinyin stehen nur unscharf und für Screenreader verborgen da.
  const text = readableText();
  for (const s of p.syllables) expect(text).not.toContain(s.py);
  expect(text).not.toContain(p.hanzi);
  expect(screen.getByText(t.session.veiled(['hanzi', 'pinyin']))).toBeInTheDocument();
  // Die Anweisung steht unter der Karte, das Mikrofon verweist darauf; eine Sprechblase gibt es erst bei der Aufnahme.
  expect(screen.getByText(t.session.sayInChinese)).toBeInTheDocument();
  expect(btn(t.session.record)).toHaveAccessibleDescription(t.session.sayInChinese);
  expect(screen.queryByText(t.session.sayAloud)).toBeNull();
  // In der Wiederholung heißt «Клон» hier «Подсказка», das Mikrofon ist aktiv.
  expect(btn(new RegExp(t.session.hint))).toBeEnabled();
  expect(btn(t.session.record)).toBeEnabled();
});

test('a recording with peak 0.01 shows «Не расслышали» and stays at «speak»', async () => {
  mic.startMic.mockImplementation(async () => micSession(0.01));
  open();
  await flush();
  await tap(t.session.next);
  await record();
  expect(screen.getByText(t.session.unrecognized)).toBeInTheDocument();
  expect(screen.getByText(t.session.unrecognized).closest('[aria-live]')).not.toBeNull();
  expect(screen.getByText(stepLabel(2, 'speak'))).toBeInTheDocument();
  expect(useClips.getState().clips).toHaveLength(0);
});

test('repeated «Не расслышали»: «Продолжить без записи» from the second miss leads on', async () => {
  mic.startMic.mockImplementation(async () => micSession(0.01));
  open();
  await flush();
  await tap(t.session.next);
  await record();
  expect(screen.getByText(t.session.unrecognized)).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: t.session.continueWithout })).toBeNull();
  await record();
  click(t.session.continueWithout);
  await flush();
  expect(screen.getByText(stepLabel(3, 'reveal'))).toBeInTheDocument();
});

test('scenario «не распознано»: the shortcut passes the forced grade, too', async () => {
  runScenario('forceUnrecognized');
  open({ type: 'scenario', id: 'bank' });
  await flush();
  await tap(t.session.listen);
  await tap(t.session.next);
  await record();
  await record();
  expect(screen.getByText(stepLabel(2, 'speak'))).toBeInTheDocument();
  click(t.session.continueWithout);
  await flush();
  expect(screen.getByText(stepLabel(3, 'analysis'))).toBeInTheDocument();
  // Im neuen Schritt ist der Zähler zurückgesetzt.
  expect(screen.queryByRole('button', { name: t.session.continueWithout })).toBeNull();
});

test('a recording error offers «Продолжить без записи» right away', async () => {
  mic.startMic.mockImplementation(async () => ({ ...micSession(), stop: vi.fn(async () => Promise.reject(Object.assign(new Error('failed'), { name: 'failed' }))) }));
  open();
  await flush();
  await tap(t.session.next);
  await record();
  expect(screen.getByText(t.mic.error)).toBeInTheDocument();
  click(t.session.continueWithout);
  await flush();
  expect(screen.getByText(stepLabel(3, 'reveal'))).toBeInTheDocument();
});

test('denied microphone: the stage explains it, «Клон» stays usable and calls speak', async () => {
  mic.startMic.mockRejectedValue(denied());
  open({ type: 'scenario', id: 'bank' });
  await flush();
  await tap(t.session.listen);
  await tap(t.session.next); // → speak
  await tap(t.session.record);
  expect(screen.getByText(t.mic.denied)).toBeInTheDocument();
  expect(btn(t.session.record)).not.toHaveAttribute('aria-busy');
  speech.speak.mockClear();
  click(t.session.clone);
  await flush();
  expect(speech.speak).toHaveBeenCalledWith(phraseById('bank-card').hanzi, { voice: 'clone', rate: 'normal' });
  // Der Prototyp-Hinweis hält den Ablauf durchklickbar.
  click(t.session.continueWithout);
  await flush();
  expect(screen.getByText(stepLabel(3, 'analysis'))).toBeInTheDocument();
});

test('without a clone the bar says «образец» and speak gets voice «sample»', async () => {
  useVoice.getState().deleteVoice();
  open({ type: 'scenario', id: 'bank' });
  await flush();
  expect(screen.getByText(t.trainer.sample)).toBeInTheDocument();
  expect(screen.queryByText(t.trainer.clone)).toBeNull();
  click(t.session.sample);
  await flush();
  expect(speech.speak).toHaveBeenCalledWith(phraseById('bank-card').hanzi, { voice: 'sample', rate: 'normal' });
});

test('silent speech output shows the hint exactly once', async () => {
  speech.speak.mockImplementation(async () => ({ silent: true }));
  open({ type: 'scenario', id: 'bank' });
  await flush();
  await tap(t.session.listen);
  expect(screen.getAllByText(t.speech.silent)).toHaveLength(1);
  click(t.session.clone);
  await flush();
  click(t.session.clone);
  await flush();
  expect(screen.queryAllByText(t.speech.silent).length).toBeLessThanOrEqual(1);
  await tap(t.session.next); // → speak
  click(t.session.clone);
  await flush();
  expect(screen.queryAllByText(t.speech.silent)).toHaveLength(0);
});

test('«listen» does not play by itself: «Послушать» plays, then the center button becomes «Дальше»', async () => {
  let finish: (r: { silent: boolean }) => void = () => {};
  open({ type: 'scenario', id: 'bank' });
  await flush();
  // Die Szene steht im ersten Schritt als Satz unter der Karte.
  expect(screen.getByText(phraseById('bank-card').scene)).toBeInTheDocument();
  expect(speech.speak).not.toHaveBeenCalled();
  expect(screen.queryByRole('button', { name: t.session.next })).toBeNull();
  expect(screen.getByText(t.session.listenHint)).toBeInTheDocument();
  speech.speak.mockImplementation(() => new Promise((r) => (finish = r)));
  await tap(t.session.listen);
  expect(speech.speak).toHaveBeenCalledWith(phraseById('bank-card').hanzi, { voice: 'clone', rate: 'normal' });
  expect(btn(t.session.listening)).toBeDisabled();
  await act(async () => finish({ silent: false }));
  expect(btn(t.session.next)).toBeEnabled();
  expect(screen.getByText(t.session.listenAgain)).toBeInTheDocument();
  // Ein Doppeltipp auf «Послушать» überspringt den Schritt nicht.
  click(t.session.next);
  await flush();
  expect(screen.getByText(stepLabel(1, 'listen'))).toBeInTheDocument();
  await tap(t.session.next);
  expect(screen.getByText(stepLabel(2, 'speak'))).toBeInTheDocument();
  expect(screen.getByText(phraseById('bank-card').situation)).toBeInTheDocument();
});

test('done segments of the step bar lead back; open ones and the current one are no buttons', async () => {
  open({ type: 'scenario', id: 'bank' });
  await flush();
  const goTo = (n: number, step: keyof typeof t.session.steps) => t.session.goToStep(n, t.session.steps[step]);
  expect(screen.queryByRole('button', { name: /Вернуться к шагу/ })).toBeNull();
  await tap(t.session.listen);
  await tap(t.session.next);
  await record(); // speak → analysis
  expect(screen.getByText(stepLabel(3, 'analysis'))).toBeInTheDocument();
  expect(screen.getAllByRole('button', { name: /Вернуться к шагу/ })).toHaveLength(2);
  const ru = () => screen.getByText(phraseById('bank-card').ru).closest('[data-veiled]');
  expect(ru()).toBeNull();
  speech.speak.mockClear();
  speech.cancelSpeech.mockClear();
  click(goTo(1, 'listen'));
  await flush();
  expect(speech.cancelSpeech).toHaveBeenCalled();
  expect(screen.getByText(stepLabel(1, 'listen'))).toBeInTheDocument();
  expect(speech.speak).not.toHaveBeenCalled(); // «listen» wartet wieder auf «Послушать»
  expect(btn(t.session.listen)).toBeEnabled();
  expect(ru()).not.toBeNull(); // Übersetzung wieder verdeckt
  expect(btn(t.session.me)).toBeEnabled(); // die Aufnahme bleibt
  expect(screen.queryByRole('button', { name: /Вернуться к шагу/ })).toBeNull();
});

test('a new phrase played through completely lands in the review plan (practice slot only)', async () => {
  expect(useStudy.getState().review['bank-card']).toBeUndefined();
  open({ type: 'scenario', id: 'bank' });
  await flush();
  expect(useStudy.getState().practice?.queue[0]).toEqual({ phraseId: 'bank-card', kind: 'new' });
  await tap(t.session.listen);
  await tap(t.session.next);
  await record(); // speak → analysis (bank-card: Доработать)
  expect(screen.getByText(stepLabel(3, 'analysis'))).toBeInTheDocument();
  expect(screen.getByText(t.grade.work)).toBeInTheDocument();
  expect(screen.getByRole('img', { name: /háng/ })).toBeInTheDocument();
  click(t.session.details);
  expect(screen.getAllByRole('img', { name: t.level.mid }).length).toBeGreaterThan(0);
  expect(btn(t.session.me)).toBeEnabled();
  click(t.session.me);
  expect(clip.playClip).toHaveBeenCalled();
  await tap(t.session.next); // → correction
  expect(screen.getByText(stepLabel(4, 'correction'))).toBeInTheDocument();
  speech.speak.mockClear();
  click(t.session.pairPlay('háng', t.session.pairTarget, t.trainer.clone));
  await flush();
  expect(speech.speak).toHaveBeenCalledWith(expect.any(String), { voice: 'clone', rate: 'slow' });
  // Vor dem ersten Versuch ist der Mittelknopf das Mikrofon, die Anweisung unter der Karte nennt die Aufgabe.
  expect(screen.queryByRole('button', { name: t.session.next })).toBeNull();
  expect(screen.getByText(t.session.saySyllable)).toBeInTheDocument();
  await record();
  expect(screen.getByText(t.session.triesOf(1, CORRECTION_TRIES))).toBeInTheDocument();
  // Danach «Дальше» in der Mitte, «Ещё раз» darunter nimmt sofort neu auf.
  await record(t.session.again);
  expect(screen.getByText(t.session.triesOf(2, CORRECTION_TRIES))).toBeInTheDocument();
  await tap(t.session.next); // → final
  await record(); // → next
  expect(screen.getByText(stepLabel(6, 'next'))).toBeInTheDocument();
  expect(screen.getByText(t.session.nextReview('завтра'))).toBeInTheDocument();
  await tap(t.session.nextPhrase);
  expect(useStudy.getState().review['bank-card']).toBeDefined();
  expect(useStudy.getState().practice?.done).toBe(1);
  expect(useStudy.getState().session).toBeNull();
  expect(screen.getByText(t.session.phraseOf(2, 6))).toBeInTheDocument();
  expect(screen.getByText(stepLabel(1, 'listen'))).toBeInTheDocument();
});

test('after the try limit «correction» offers only «Дальше»', async () => {
  open({ type: 'scenario', id: 'bank' });
  await flush();
  act(() => useSessionItem.getState().setItem({ step: 'correction', firstGrade: 'work', lastGrade: 'work' }));
  await record();
  for (let i = 1; i < CORRECTION_TRIES; i++) await record(t.session.again);
  expect(screen.getByText(t.session.triesOf(CORRECTION_TRIES, CORRECTION_TRIES))).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: t.session.record })).toBeNull();
  expect(screen.queryByRole('button', { name: t.session.again })).toBeNull();
  expect(btn(t.session.next)).toBeEnabled();
});

const target = (py: string, voice: string = t.trainer.clone) => t.session.pairPlay(py, t.session.pairTarget, voice);
const yours = (py: string, voice: string = t.trainer.clone) => t.session.pairPlay(py, t.session.pairYours, voice);

test('the minimal pair speaks hanzi in the right tone, never pinyin: target, then own mistake', async () => {
  open({ type: 'scenario', id: 'bank' });
  await flush();
  act(() => useSessionItem.getState().setItem({ step: 'correction', firstGrade: 'work', lastGrade: 'work' }));
  speech.speak.mockClear();
  click(target('háng'));
  await flush();
  click(yours('hàng'));
  await flush();
  // Ziel als Homophon 航 (nicht 行, das die TTS oft als xíng liest), Fehler als 沆.
  expect(speech.speak.mock.calls).toEqual([
    ['航', { voice: 'clone', rate: 'slow' }],
    ['沆', { voice: 'clone', rate: 'slow' }],
  ]);
});

test('correction has no separate «медленно»: two role buttons, the voice is named once', async () => {
  open({ type: 'scenario', id: 'bank' });
  await flush();
  act(() => useSessionItem.getState().setItem({ step: 'correction', firstGrade: 'work', lastGrade: 'work' }));
  expect(screen.getByText(t.session.pairHeading)).toBeInTheDocument();
  expect(screen.getByText(t.session.pairTarget)).toBeInTheDocument();
  expect(screen.getByText(t.session.pairYours)).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /медленно/ })).toBeNull();
  expect(screen.getAllByText(t.trainer.clone).length).toBe(2); // Leiste + Überschrift des Paars
});

test('without a clone the correction audio is labelled «образец»', async () => {
  runScenario('cloneNone');
  open({ type: 'scenario', id: 'bank' });
  await flush();
  act(() => useSessionItem.getState().setItem({ step: 'correction', firstGrade: 'work', lastGrade: 'work' }));
  expect(btn(target('háng', t.trainer.sample))).toBeInTheDocument();
  expect(btn(yours('hàng', t.trainer.sample))).toBeInTheDocument();
  expect(screen.queryByText(t.trainer.clone)).toBeNull();
});

test('a pair side without hanzi (sandhi) is plain text, the target plays the whole form', async () => {
  open({ type: 'lesson', index: 0 });
  await flush();
  expect(useSessionItem.getState().item?.phraseId).toBe('greet-hello');
  act(() => useSessionItem.getState().setItem({ step: 'correction', firstGrade: 'work', lastGrade: 'work' }));
  expect(screen.getByText('nǐ hǎo')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /^nǐ hǎo/ })).toBeNull();
  speech.speak.mockClear();
  click(target('ní hǎo'));
  await flush();
  // Zielform aus zwei Zeichen: ganz gesprochen (ní hǎo), nie das isolierte 你 im Fehlerton.
  expect(speech.speak.mock.calls).toEqual([['你好', { voice: 'clone', rate: 'slow' }]]);
});

test('from «Разбор» on the phrase is a syllable strip; the analysis sits on the same card', async () => {
  open({ type: 'scenario', id: 'bank' });
  await flush();
  act(() => useSessionItem.getState().setItem({ step: 'analysis', firstGrade: 'work' }));
  const p = phraseById('bank-card');
  expect(screen.getByTestId('strip-full')).toBeInTheDocument();
  expect(screen.queryByText(p.situation)).toBeNull();
  const card = screen.getByRole('region', { name: t.session.phrase });
  expect(card).toContainElement(screen.getByText(t.grade.work));
  expect(card).toContainElement(screen.getByText(p.ru));
  // Ohne Scrollen (und ohne IntersectionObserver) kein haftender Kopf.
  expect(screen.queryByTestId('strip-compact')).toBeNull();
  act(() => useSessionItem.getState().setItem({ step: 'correction' }));
  expect(screen.getByTestId('strip-compact')).toBeInTheDocument();
  expect(screen.queryByTestId('strip-full')).toBeNull();
});

test('slowText: the whole target form when it has hanzi, otherwise the phrase syllable', () => {
  expect(slowText(phraseById('greet-hello'))).toBe('你好');
  expect(slowText(phraseById('greet-chinese'))).toBe('不太');
  expect(slowText(phraseById('ask-toilet'))).toBe('哪里');
  expect(slowText(phraseById('taxi-wechat'))).toBe('可以');
  expect(slowText(phraseById('bank-card'))).toBe('航');
  const p = phraseById('bank-card');
  const focus = { ...p.attempts![0].focus!, pairHanzi: [null, null] as [null, null] };
  const plain = { ...p, attempts: [{ ...p.attempts![0], focus }, p.attempts![1]] as typeof p.attempts };
  expect(slowText(plain)).toBe('行');
});

test('the live region is always present and re-announces the same hint after each attempt', async () => {
  mic.startMic.mockImplementation(async () => micSession(0.01));
  open();
  await flush();
  const region = document.querySelector('[role="status"][aria-live="polite"]');
  expect(region).not.toBeNull();
  expect(region).toBeEmptyDOMElement();
  await tap(t.session.next);
  await record();
  const first = screen.getByText(t.session.unrecognized);
  await record();
  const second = screen.getByText(t.session.unrecognized);
  expect(second).not.toBe(first);
  expect(second.closest('[aria-live]')).toBe(document.querySelector('[role="status"][aria-live="polite"]'));
});

/** Klickt sich mit verweigertem Mikrofon und Prototyp-Hinweis durch die ganze Sitzung. */
async function playThrough() {
  for (let guard = 0; guard < 300; guard++) {
    if (screen.queryByText(t.summary.title)) return;
    const named = (n: string) => screen.queryByRole('button', { name: n });
    const next = named(t.session.nextPhrase) ?? named(t.session.finish);
    const further = named(t.session.next);
    const listen = named(t.session.listen);
    const skip = named(t.session.continueWithout);
    const recordBtn = named(t.session.record);
    await advance(500); // Sperre gegen Doppeltippen
    if (next) fireEvent.click(next);
    else if (further && !further.hasAttribute('disabled')) fireEvent.click(further);
    else if (listen) fireEvent.click(listen);
    else if (skip) fireEvent.click(skip);
    else if (recordBtn && !recordBtn.hasAttribute('disabled')) fireEvent.click(recordBtn);
    await flush();
  }
  throw new Error(`Sitzung nicht beendet: ${JSON.stringify(useSessionItem.getState().item)} ${JSON.stringify(useStudy.getState().session?.done)}`);
}

test('all 10 phrases with the prototype hint end in «Сессия завершена»; «Готово» ends the session', { timeout: 30_000 }, async () => {
  runScenario('micDenied');
  mic.startMic.mockRejectedValue(denied()); // wie startMic bei micDenied
  open();
  await flush();
  await playThrough();
  expect(screen.getByText(t.summary.title)).toBeInTheDocument();
  expect(screen.getByText(t.summary.meta(10, 1))).toBeInTheDocument();
  expect(screen.getByText(t.summary.plan)).toBeInTheDocument();
  expect(useStudy.getState().session?.done).toBe(10);
  click(t.summary.done);
  expect(useStudy.getState().session).toBeNull();
  expect(useStudy.getState().completedDay).toBe(today());
  expect(useFlow.getState().flow).toBeNull();
});

test('× in the summary ends the session; «Ещё 5 фраз» then starts new phrases at «listen»', async () => {
  const st = useStudy.getState();
  st.startToday();
  useStudy.getState().session!.queue.forEach((q) => useStudy.getState().completeItem(q.phraseId, 'good'));
  open();
  await flush();
  expect(screen.getByText(t.summary.title)).toBeInTheDocument();
  click(t.flow.close);
  expect(useFlow.getState().flow).toBeNull();
  expect(useStudy.getState().session).toBeNull();
  expect(useStudy.getState().completedDay).toBe(today());
  cleanup();
  render(<TodayScreen />);
  click(t.today.extra);
  render(<FlowHost />);
  await flush();
  expect(screen.queryByText(t.summary.title)).toBeNull();
  expect(screen.getByText(t.session.phraseOf(1, 5))).toBeInTheDocument();
  expect(useSessionItem.getState().item?.step).toBe('listen');
  expect(useSessionItem.getState().item?.kind).toBe('new');
});

test('summary shows the hardest spot with «до / после»', async () => {
  open({ type: 'scenario', id: 'bank' });
  await flush();
  await tap(t.session.listen);
  await tap(t.session.next);
  await record();
  await tap(t.session.next);
  await record();
  await record(t.session.again);
  await tap(t.session.next);
  await record();
  await tap(t.session.nextPhrase);
  // Den Rest der Übung als erledigt markieren.
  act(() => useStudy.setState((s) => ({ practice: { ...s.practice!, done: s.practice!.queue.length } })));
  expect(screen.getByText(t.summary.hardest)).toBeInTheDocument();
  clip.playClip.mockClear();
  click(new RegExp(t.summary.before));
  click(new RegExp(t.summary.after));
  expect(clip.playClip).toHaveBeenCalledTimes(2);
  expect(clip.playClip.mock.calls[0][0]).not.toBe(clip.playClip.mock.calls[1][0]);
  click(t.summary.done);
  expect(useStudy.getState().practice).toBeNull();
});

test('rehydrating mid-session: the current item restarts at «context», «Я» is disabled', async () => {
  const st = useStudy.getState();
  st.startToday();
  const q = useStudy.getState().session!.queue;
  st.completeItem(q[0].phraseId, 'good');
  // Zustand vor dem Neuladen: zweites Item mitten in der Analyse, Clips (Blob-URLs) sind weg.
  useSessionItem.setState({ item: { phraseId: q[1].phraseId, kind: q[1].kind, step: 'analysis', usedHint: false, firstGrade: 'work', correctionTries: 0, clipIds: ['clip-x'] } });
  useClips.getState().clearAll();
  open();
  await flush();
  expect(screen.getByText(t.session.phraseOf(2, 10))).toBeInTheDocument();
  expect(screen.getByText(stepLabel(1, 'context'))).toBeInTheDocument();
  expect(useSessionItem.getState().item?.step).toBe('context');
  expect(btn(t.session.me)).toBeDisabled();
});

test('× asks before leaving mid-item; «Закончить» closes without ending the session', async () => {
  open();
  await flush();
  await tap(t.session.next);
  click(t.flow.close);
  expect(screen.getByText(t.session.endTitle)).toBeInTheDocument();
  click(t.session.endContinue);
  expect(useFlow.getState().flow).not.toBeNull();
  click(t.flow.close);
  click(t.session.endConfirm);
  expect(useFlow.getState().flow).toBeNull();
  expect(useStudy.getState().session).not.toBeNull();
  expect(useStudy.getState().completedDay).toBeNull();
});

test('× at the very start closes directly', async () => {
  open();
  await flush();
  click(t.flow.close);
  expect(useFlow.getState().flow).toBeNull();
});

test('a practice set without phrases opens no empty session', async () => {
  open({ type: 'scenario', id: 'doctor' });
  await flush();
  expect(screen.getByText(t.session.emptyTitle)).toBeInTheDocument();
  expect(useStudy.getState().practice).toBeNull();
  click(t.common.close);
  expect(useFlow.getState().flow).toBeNull();
});

test('offline: a set of only new phrases opens the empty state that names the missing network', async () => {
  runScenario('offline');
  open({ type: 'spot', id: 'tone2' });
  await flush();
  expect(screen.getByText(t.offline.short)).toBeInTheDocument();
  expect(screen.getByText(t.offline.emptyBody)).toBeInTheDocument();
  expect(useStudy.getState().practice).toBeNull();
});

test('dev hook: setItem merges into the current item', async () => {
  open({ type: 'scenario', id: 'bank' });
  await flush();
  act(() => useSessionItem.getState().setItem({ step: 'speak', lastGrade: 'unrecognized' }));
  expect(screen.getByText(t.session.unrecognized)).toBeInTheDocument();
});
