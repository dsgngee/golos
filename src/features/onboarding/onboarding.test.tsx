import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { t } from '../../content/ru';
import { onboardingCloneText } from '../../data/onboarding';
import { useClock, today } from '../../store/clock';
import { useStudy, todayStatus } from '../../store/study';
import { useVoice } from '../../store/voice';
import { OnboardingFlow } from './OnboardingFlow';

const mic = vi.hoisted(() => ({ startMic: vi.fn() }));
const speech = vi.hoisted(() => ({ speak: vi.fn(async () => {}) }));
vi.mock('../../audio/mic', () => ({ startMic: mic.startMic, SILENCE_PEAK: 0.04 }));
vi.mock('../../audio/speech', () => ({ speak: speech.speak }));

function session(peak: number, durationMs = 6000) {
  return {
    level: () => 0.1,
    stop: vi.fn(async () => ({ url: 'blob:test', durationMs, peak })),
    cancel: vi.fn(),
  };
}

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const flush = () => act(async () => {});
const advance = (ms: number) => act(async () => { vi.advanceTimersByTime(ms); });

beforeEach(() => {
  vi.useFakeTimers();
  useVoice.getState().reset();
  useStudy.getState().reset();
  useClock.getState().reset();
  mic.startMic.mockReset();
  speech.speak.mockClear();
});
afterEach(() => vi.useRealTimers());

function toConsent() {
  const view = render(<OnboardingFlow />);
  click(t.onboarding.start);
  click(t.onboarding.next); // Ziel
  click(t.onboarding.next); // Niveau
  return view;
}

function agree() {
  fireEvent.click(screen.getByRole('checkbox'));
  click(t.onboarding.agree);
}

test('welcome shows the honesty sentence verbatim from the briefing, the same as in the profile', () => {
  render(<OnboardingFlow />);
  const briefing = 'Слушайте материал своим голосом для повторения; для максимального запоминания комбинируйте с проговариванием вслух';
  expect(screen.getByText(briefing)).toBeInTheDocument();
  expect(t.onboarding.honesty).toBe(t.profile.aboutText);
});

test('full run with a mocked microphone ends in the experienced state with a clone', async () => {
  mic.startMic.mockResolvedValue(session(0.3));
  toConsent();
  agree();
  click(t.session.record);
  await flush();
  expect(screen.getByRole('button', { name: t.common.done })).toBeDisabled();
  await advance(5000);
  expect(screen.getByRole('button', { name: t.common.done })).toBeEnabled();
  click(t.common.done);
  await flush();
  expect(useVoice.getState().step).toBe('creating');
  expect(screen.getByText(t.onboarding.creating)).toBeInTheDocument();
  await advance(3000);
  expect(useVoice.getState().step).toBe('ready');
  expect(useVoice.getState().clone).toBe('ready');
  expect(screen.getByText(t.onboarding.ready)).toBeInTheDocument();
  click(t.player.play);
  expect(speech.speak).toHaveBeenCalledWith(onboardingCloneText, { voice: 'clone', rate: 'normal' });
  click(t.onboarding.toLessons);
  expect(useVoice.getState().onboardingDone).toBe(true);
  expect(todayStatus(useStudy.getState(), today()).newCount).toBe(6);
});

test('goal and level choices land in the study store', async () => {
  render(<OnboardingFlow />);
  click(t.onboarding.start);
  click(t.onboarding.goals.work);
  click(t.onboarding.next);
  click(t.onboarding.levels[2]);
  expect(useStudy.getState().goal).toBe('work');
  expect(useStudy.getState().level).toBe(2);
});

test('«Позже» at consent completes onboarding without a clone', async () => {
  toConsent();
  click(t.onboarding.later);
  expect(useVoice.getState().onboardingDone).toBe(true);
  expect(useVoice.getState().clone).toBe('none');
  expect(useStudy.getState().learned.length).toBeGreaterThan(0);
});

test('declining consent continues with the sample', async () => {
  toConsent();
  click(t.onboarding.decline);
  expect(useVoice.getState().onboardingDone).toBe(true);
  expect(useVoice.getState().clone).toBe('none');
});

test('denied microphone explains and the prototype hint continues', async () => {
  mic.startMic.mockRejectedValue(Object.assign(new Error('denied'), { name: 'denied' }));
  toConsent();
  agree();
  click(t.session.record);
  await flush();
  expect(screen.getByText(t.mic.denied)).toBeInTheDocument();
  click(t.onboarding.skipRecording);
  expect(useVoice.getState().step).toBe('creating');
});

test('a too quiet recording shows the hint and allows recording again', async () => {
  const quiet = session(0.01);
  mic.startMic.mockResolvedValue(quiet);
  toConsent();
  agree();
  click(t.session.record);
  await flush();
  await advance(10000); // Auto-Stopp
  expect(quiet.stop).toHaveBeenCalled();
  expect(screen.getByText(t.onboarding.tooQuiet)).toBeInTheDocument();
  expect(useVoice.getState().step).toBe('record');
  expect(screen.getByRole('button', { name: t.session.record })).toBeEnabled();
});

test('a failed recording shows an error and allows recording again', async () => {
  const s = session(0.3);
  s.stop.mockRejectedValue(Object.assign(new Error('failed'), { name: 'failed' }));
  mic.startMic.mockResolvedValue(s);
  toConsent();
  agree();
  click(t.session.record);
  await flush();
  click(t.session.stop);
  await flush();
  expect(screen.getByText(t.onboarding.failed)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: t.session.record })).toBeEnabled();
});

test('unmounting while recording cancels the microphone session', async () => {
  const s = session(0.3);
  mic.startMic.mockResolvedValue(s);
  const { unmount } = toConsent();
  agree();
  click(t.session.record);
  await flush();
  unmount();
  expect(s.cancel).toHaveBeenCalled();
});

test('re-record starts at record, skips «ready» and returns into the app', async () => {
  useVoice.setState({ onboardingDone: true, clone: 'ready', consent: true });
  useVoice.getState().startRerecord();
  mic.startMic.mockRejectedValue(Object.assign(new Error('denied'), { name: 'denied' }));
  render(<OnboardingFlow />);
  click(t.session.record);
  await flush();
  click(t.onboarding.skipRecording);
  await advance(3000);
  expect(useVoice.getState().rerecord).toBe(false);
  expect(useVoice.getState().clone).toBe('ready');
});

test('back in re-record mode cancels without changes', () => {
  useVoice.setState({ onboardingDone: true, clone: 'ready', consent: true });
  useVoice.getState().startRerecord();
  render(<OnboardingFlow />);
  click(t.common.back);
  expect(useVoice.getState().rerecord).toBe(false);
  expect(useVoice.getState().clone).toBe('ready');
});
