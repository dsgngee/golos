import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, test } from 'vitest';
import { FlowHost } from '../../app/FlowHost';
import { MainShell } from '../../app/MainShell';
import { useNav } from '../../app/navigation';
import { runScenario } from '../../app/scenarios';
import { t } from '../../content/ru';
import { useFlow } from '../../store/flow';
import { useStudy } from '../../store/study';
import { useUi } from '../../store/ui';
import { useVoice } from '../../store/voice';
import { OnboardingFlow } from '../onboarding/OnboardingFlow';
import { TodayScreen } from './TodayScreen';

beforeEach(() => {
  runScenario('reset');
  useUi.setState({ offlineNoticeShown: false, progressSegment: 'map' });
});

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

test('ready: card shows counts and ring 0/10', () => {
  runScenario('ready');
  render(<TodayScreen />);
  expect(screen.getByText('6 новых фраз · 4 повторения')).toBeInTheDocument();
  expect(screen.getByRole('img', { name: 'Выполнено 0 из 10' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Начать' })).toBeInTheDocument();
});

test('sessionDone: shows «На сегодня всё» and the extra button', () => {
  runScenario('sessionDone');
  render(<TodayScreen />);
  expect(screen.getByText('На сегодня всё')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Ещё 5 фраз' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Начать' })).toBeNull();
});

test('missedDay: welcome-back text replaces the meta', () => {
  runScenario('missedDay');
  render(<TodayScreen />);
  expect(screen.getByText(/С возвращением/)).toBeInTheDocument();
  expect(screen.queryByText(/новых фраз/)).toBeNull();
});

test('cloneNone: offers to create the voice and starts the re-record with consent first', () => {
  runScenario('cloneNone');
  render(<TodayScreen />);
  click('Создайте свой голос');
  expect(useVoice.getState().rerecord).toBe(true);
  expect(useVoice.getState().step).toBe('consent');
});

test('cloneCreating: row without action', () => {
  runScenario('cloneCreating');
  render(<TodayScreen />);
  expect(screen.getByText('Голос создаётся…')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Голос создаётся/ })).toBeNull();
});

test('«Начать» opens the session flow; after starting it reads «Продолжить»', () => {
  runScenario('ready');
  render(<TodayScreen />);
  click('Начать');
  expect(useFlow.getState().flow).toEqual({ kind: 'session', source: { type: 'today' } });
});

test('in progress: «Продолжить»', () => {
  runScenario('ready');
  const { startToday, completeItem } = (useStudy).getState();
  startToday();
  const first = (useStudy).getState().session!.queue[0];
  completeItem(first.phraseId, 'good');
  render(<TodayScreen />);
  expect(screen.getByRole('button', { name: 'Продолжить' })).toBeInTheDocument();
});

test('«Ещё 5 фраз» opens an extra session', () => {
  runScenario('sessionDone');
  render(<TodayScreen />);
  click('Ещё 5 фраз');
  expect(useFlow.getState().flow).toEqual({ kind: 'session', source: { type: 'today', extra: true } });
});

test('listen link and quick links', () => {
  runScenario('ready');
  render(<TodayScreen />);
  click(/Повторить на слух/);
  expect(useFlow.getState().flow).toEqual({ kind: 'listen' });
  click(/Аудио-дневник/);
  expect(useNav.getState().tab).toBe('progress');
  expect(useUi.getState().progressSegment).toBe('diary');
  useNav.getState().switchTab('today');
  click(/Карта произношения/);
  expect(useUi.getState().progressSegment).toBe('map');
  useNav.getState().switchTab('today');
  click(/Курс/);
  expect(useNav.getState().tab).toBe('course');
  expect(useNav.getState().stacks.course.at(-1)?.name).toBe('course.lessons');
});

test('clock jumps never leave a startable empty session', () => {
  runScenario('sessionDone');
  for (let i = 0; i < 40; i++) {
    act(() => runScenario('nextDay'));
  }
  render(<TodayScreen />);
  const start = screen.queryByRole('button', { name: /Начать|Продолжить/ });
  if (start) {
    click(start.textContent ?? '');
    expect(useFlow.getState().flow?.kind).toBe('session');
    expect(useStudy.getState().session?.queue.length ?? 0).toBeGreaterThan(0);
  } else {
    expect(screen.getByText('На сегодня всё')).toBeInTheDocument();
  }
  expect(screen.queryByText(/-\d/)).toBeNull();
});

test('offline: banner once per app session', () => {
  runScenario('offline');
  const { unmount } = render(<TodayScreen />);
  expect(useUi.getState().banner?.title).toBe(t.offline.banner);
  act(() => useUi.getState().hideBanner());
  unmount();
  render(<TodayScreen />);
  expect(useUi.getState().banner).toBeNull();
});

test('FlowHost: tabs and dock become inert while a flow is open', () => {
  runScenario('ready');
  render(<MainShell />);
  const dock = screen.getByRole('tablist', { hidden: true });
  expect(dock.closest('[inert]')).toBeNull();
  act(() => useFlow.getState().open({ kind: 'listen' }));
  expect(dock.closest('[inert]')).not.toBeNull();
  expect(dock.closest('[aria-hidden="true"]')).not.toBeNull();
  expect(screen.getByTestId('flow-host')).toBeInTheDocument();
  click('Закрыть');
  expect(useFlow.getState().flow).toBeNull();
  expect(dock.closest('[inert]')).toBeNull();
});

test('FlowHost renders nothing without a flow', () => {
  const { container } = render(<FlowHost />);
  expect(container).toBeEmptyDOMElement();
});

test('re-record without consent: consent first, declining just cancels', () => {
  runScenario('cloneNone');
  useVoice.getState().startRerecord();
  render(<OnboardingFlow />);
  expect(useVoice.getState().step).toBe('consent');
  const before = { ...useVoice.getState() };
  click('Позже');
  expect(useVoice.getState().rerecord).toBe(false);
  expect(useVoice.getState().onboardingDone).toBe(true);
  expect(useVoice.getState().clone).toBe(before.clone);
});

test('re-record without consent: agreeing leads to the record step', () => {
  runScenario('cloneNone');
  useVoice.getState().startRerecord();
  render(<OnboardingFlow />);
  fireEvent.click(screen.getByRole('checkbox'));
  click('Согласен(-на)');
  expect(useVoice.getState().step).toBe('record');
  expect(useVoice.getState().rerecord).toBe(true);
});
