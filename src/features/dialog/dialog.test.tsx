import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { FlowHost } from '../../app/FlowHost';
import { runScenario } from '../../app/scenarios';
import { t } from '../../content/ru';
import { dialogs } from '../../data/dialogs';
import { useFlow } from '../../store/flow';
import { useProto } from '../../store/proto';

const speech = vi.hoisted(() => ({ speak: vi.fn(async () => ({ silent: false })), cancelSpeech: vi.fn() }));
const mic = vi.hoisted(() => ({ startMic: vi.fn() }));
const clip = vi.hoisted(() => ({ playClip: vi.fn(async (_url: string) => {}) }));
vi.mock('../../audio/speech', () => ({ speak: speech.speak, cancelSpeech: speech.cancelSpeech }));
vi.mock('../../audio/mic', () => ({ startMic: mic.startMic, SILENCE_PEAK: 0.04 }));
vi.mock('../../audio/playClip', () => ({ playClip: clip.playClip }));

const bank = dialogs[0];
let urlNo = 0;
function micSession(peak = 0.5) {
  return {
    level: () => 0.1,
    stop: vi.fn(async () => ({ url: `blob:dlg-${++urlNo}`, durationMs: 2000, peak })),
    cancel: vi.fn(),
  };
}
const btn = (name: string | RegExp) => screen.getByRole('button', { name });
const click = (name: string | RegExp) => fireEvent.click(btn(name));
const flush = () => act(async () => {});
const advance = (ms: number) =>
  act(async () => {
    vi.advanceTimersByTime(ms);
  });

function open() {
  act(() => useFlow.getState().open({ kind: 'dialog', id: 'bank' }));
  return render(<FlowHost />);
}
async function record() {
  click(t.session.record);
  await flush();
  click(t.session.stop);
  await flush();
  await advance(600);
}
async function answerTurn() {
  click(t.session.clone);
  await flush();
  await record();
}

beforeEach(() => {
  vi.useFakeTimers();
  runScenario('ready');
  useProto.setState({ forceUnrecognized: false });
  speech.speak.mockReset();
  speech.speak.mockImplementation(async () => ({ silent: false }));
  mic.startMic.mockReset();
  mic.startMic.mockImplementation(async () => micSession());
  clip.playClip.mockClear();
});
afterEach(() => {
  vi.useRealTimers();
});

test('start: header, first partner line is spoken with the partner voice', async () => {
  open();
  await flush();
  expect(screen.getByText(t.dialog.header(bank.title, 1, 5))).toBeInTheDocument();
  expect(screen.getByText(bank.turns[0].partner.hanzi)).toBeInTheDocument();
  expect(screen.getByText(t.dialog.yourTurn)).toBeInTheDocument();
  expect(screen.getByText(t.dialog.turnHint)).toBeInTheDocument();
  expect(speech.speak).toHaveBeenCalledWith(bank.turns[0].partner.hanzi, expect.objectContaining({ voice: 'partner' }));
});

test('microphone is visible but disabled until the clone has spoken the line', async () => {
  open();
  await flush();
  expect(btn(t.session.record)).toBeVisible();
  expect(btn(t.session.record)).toBeDisabled();
  click(t.session.clone);
  await flush();
  expect(speech.speak).toHaveBeenCalledWith(bank.turns[0].user.hanzi, expect.objectContaining({ voice: expect.stringMatching(/clone|sample/) }));
  expect(screen.getByText(bank.turns[0].user.hanzi)).toBeInTheDocument();
  expect(btn(t.session.record)).toBeEnabled();
});

test('recording adds the user bubble with a chip and the next partner line appears', async () => {
  open();
  await flush();
  await answerTurn();
  expect(screen.getByText(t.grade.good)).toBeInTheDocument();
  expect(screen.getByText(bank.turns[1].partner.hanzi)).toBeInTheDocument();
  expect(screen.getByText(t.dialog.header(bank.title, 2, 5))).toBeInTheDocument();
  expect(speech.speak).toHaveBeenCalledWith(bank.turns[1].partner.hanzi, expect.objectContaining({ voice: 'partner' }));
  expect(btn(t.session.me)).toBeDisabled();
  expect(btn(t.session.record)).toBeDisabled();
});

test('«Я» plays the last recording of the current turn', async () => {
  open();
  await flush();
  click(t.session.clone);
  await flush();
  expect(btn(t.session.me)).toBeDisabled();
  click(t.session.record);
  await flush();
  click(t.session.stop);
  await flush();
  // Während der Verarbeitungspause gehört der Clip noch zum aktuellen Zug.
  expect(btn(t.session.me)).toBeEnabled();
  click(t.session.me);
  expect(clip.playClip).toHaveBeenCalledWith(expect.stringMatching(/^blob:dlg-/));
});

test('five turns end with the summary, the hardest line, repeat and finish', async () => {
  open();
  await flush();
  for (let i = 0; i < 5; i++) await answerTurn();
  expect(screen.getByText(t.dialog.done)).toBeInTheDocument();
  const hardest = bank.turns.find((x) => x.user.grade === 'work')!;
  expect(screen.getByText(hardest.user.cue)).toBeInTheDocument();
  click(t.dialog.repeat);
  await flush();
  expect(screen.getByText(t.dialog.header(bank.title, 1, 5))).toBeInTheDocument();
  expect(screen.queryByText(t.grade.good)).toBeNull();
  for (let i = 0; i < 5; i++) await answerTurn();
  click(t.dialog.finish);
  expect(useFlow.getState().flow).toBeNull();
});

test('silence: «Не расслышали», same turn stays active, microphone stays enabled', async () => {
  mic.startMic.mockImplementation(async () => micSession(0.01));
  open();
  await flush();
  await answerTurn();
  expect(screen.getByText(t.grade.unrecognized)).toBeInTheDocument();
  expect(screen.getByText(t.dialog.header(bank.title, 1, 5))).toBeInTheDocument();
  expect(screen.queryByText(bank.turns[1].partner.hanzi)).toBeNull();
  expect(btn(t.session.record)).toBeEnabled();
});

test('forceUnrecognized behaves like silence', async () => {
  useProto.setState({ forceUnrecognized: true });
  open();
  await flush();
  await answerTurn();
  expect(screen.getByText(t.grade.unrecognized)).toBeInTheDocument();
  expect(screen.getByText(t.dialog.header(bank.title, 1, 5))).toBeInTheDocument();
});

test('repeated «не распознано»: «Продолжить без записи» from the second miss, also with forceUnrecognized', async () => {
  useProto.setState({ forceUnrecognized: true });
  open();
  await flush();
  await answerTurn();
  expect(screen.queryByRole('button', { name: t.session.continueWithout })).toBeNull();
  await record();
  click(t.session.continueWithout);
  await flush();
  expect(screen.getByText(t.dialog.header(bank.title, 2, 5))).toBeInTheDocument();
  // Neuer Zug: der Zähler beginnt von vorn.
  expect(screen.queryByRole('button', { name: t.session.continueWithout })).toBeNull();
});

test('a recording error offers «Продолжить без записи» right away', async () => {
  mic.startMic.mockImplementation(async () => ({ ...micSession(), stop: vi.fn(async () => Promise.reject(Object.assign(new Error('failed'), { name: 'failed' }))) }));
  open();
  await flush();
  await answerTurn();
  expect(screen.getByText(t.mic.error)).toBeInTheDocument();
  click(t.session.continueWithout);
  await flush();
  expect(screen.getByText(t.dialog.header(bank.title, 2, 5))).toBeInTheDocument();
});

test('microphone denied: explanation and «Продолжить без записи» counts as a recording', async () => {
  mic.startMic.mockImplementation(async () => {
    throw Object.assign(new Error('denied'), { name: 'denied' });
  });
  open();
  await flush();
  click(t.session.clone);
  await flush();
  click(t.session.record);
  await flush();
  expect(screen.getByText(t.mic.denied)).toBeInTheDocument();
  expect(btn(t.session.clone)).toBeEnabled();
  click(t.session.continueWithout);
  await flush();
  expect(screen.getByText(t.grade.good)).toBeInTheDocument();
  expect(screen.getByText(t.dialog.header(bank.title, 2, 5))).toBeInTheDocument();
});

test('silent speech: the hint appears once', async () => {
  speech.speak.mockImplementation(async () => ({ silent: true }));
  open();
  await flush();
  expect(screen.getAllByText(t.speech.silent)).toHaveLength(1);
  click(t.session.clone);
  await flush();
  expect(screen.getAllByText(t.speech.silent)).toHaveLength(1);
});

test('grade chip opens the analysis sheet with the focus text', async () => {
  open();
  await flush();
  for (let i = 0; i < 3; i++) await answerTurn();
  const focus = bank.turns[2].user.focus!;
  fireEvent.click(screen.getAllByRole('button', { name: t.dialog.analysisOpen })[2]);
  await flush();
  expect(screen.getByText(focus.text)).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: t.dialog.analysisTitle })).toBeInTheDocument();
});

test('unknown dialog id shows an empty state with close', async () => {
  act(() => useFlow.getState().open({ kind: 'dialog', id: 'nope' }));
  render(<FlowHost />);
  await flush();
  expect(screen.getByText(t.dialog.notFoundTitle)).toBeInTheDocument();
  click(t.common.close);
  expect(useFlow.getState().flow).toBeNull();
});

test('unmount cancels speech', async () => {
  const { unmount } = open();
  await flush();
  speech.cancelSpeech.mockClear();
  unmount();
  expect(speech.cancelSpeech).toHaveBeenCalled();
});

test('after a denial, skipping on the next turn is only offered once the clone has spoken', async () => {
  mic.startMic.mockImplementation(async () => {
    throw Object.assign(new Error('denied'), { name: 'denied' });
  });
  open();
  await flush();
  click(t.session.clone);
  await flush();
  click(t.session.record);
  await flush();
  click(t.session.continueWithout);
  await flush();
  expect(screen.getByText(t.dialog.header(bank.title, 2, 5))).toBeInTheDocument();
  expect(screen.getByText(t.mic.denied)).toBeInTheDocument();
  expect(screen.queryByText(t.session.continueWithout)).toBeNull();
  click(t.session.clone);
  await flush();
  click(t.session.continueWithout);
  await flush();
  expect(screen.getByText(t.dialog.header(bank.title, 3, 5))).toBeInTheDocument();
});
