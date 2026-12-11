import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, test } from 'vitest';
import { FlowHost } from '../../app/FlowHost';
import { MainShell } from '../../app/MainShell';
import { useNav } from '../../app/navigation';
import { runScenario } from '../../app/scenarios';
import { courses } from '../../data/courses';
import { phraseById } from '../../data/phrases';
import { hardSpots } from '../../data/progress';
import { t } from '../../content/ru';
import { useFlow } from '../../store/flow';
import { useProto } from '../../store/proto';
import { useStudy } from '../../store/study';
import { useUi } from '../../store/ui';
import { useVoice } from '../../store/voice';
import { OnboardingFlow } from '../onboarding/OnboardingFlow';
import { listenIds, listenMinutes } from '../listen/sources';
import { practiceQueue, prepareQueue } from '../session/queue';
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

test('«Начать» opens the session flow for today', () => {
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

test('quick links show lesson number and hard-spot count', () => {
  runScenario('ready');
  render(<TodayScreen />);
  const st = useStudy.getState();
  const total = courses[st.goal].lessons.length;
  expect(screen.getByText(courses[st.goal].title)).toBeInTheDocument();
  expect(screen.getByText(t.today.lessonOf(st.lessonIndex + 1, total))).toBeInTheDocument();
  // Dieselbe Quelle wie die Karte: Variante B zeigt «Трудные места · 4».
  const hard = hardSpots().length;
  expect(hard).toBe(4);
  expect(screen.getByText(t.today.spots(hard))).toBeInTheDocument();
});

test('listen link: duration is computed from today\'s selection, not fixed', () => {
  runScenario('ready');
  render(<TodayScreen />);
  const ids = listenIds({ type: 'today' });
  expect(ids.length).toBeGreaterThan(0);
  const min = listenMinutes(ids.map((id) => phraseById(id).hanzi), 'normal');
  expect(screen.getByRole('button', { name: t.listen.openWith(min) })).toBeInTheDocument();
});

test('listen link without anything to repeat: no minutes', () => {
  runScenario('ready');
  act(() => useStudy.setState({ review: {}, learned: [] }));
  render(<TodayScreen />);
  expect(screen.getByRole('button', { name: t.listen.open })).toBeInTheDocument();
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

test('offline: the card offers only reviews, the session has no new phrases', () => {
  runScenario('offline');
  const { unmount } = render(<TodayScreen />);
  expect(screen.getByText('4 повторения')).toBeInTheDocument();
  expect(screen.queryByText(/нов/)).toBeNull();
  expect(screen.getByRole('img', { name: 'Выполнено 0 из 4' })).toBeInTheDocument();
  click('Начать');
  const queue = useStudy.getState().session!.queue;
  expect(queue).toHaveLength(4);
  expect(queue.every((q) => q.kind === 'review')).toBe(true);
  // Nach den Wiederholungen: «На сегодня всё» ohne Zusatzsitzung, nichts Leeres zum Starten.
  queue.forEach((q) => useStudy.getState().completeItem(q.phraseId, 'good'));
  useStudy.getState().endSession();
  unmount();
  act(() => useFlow.getState().close());
  render(<TodayScreen />);
  expect(screen.getByText('На сегодня всё')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Ещё|Начать|Продолжить/ })).toBeNull();
  useStudy.getState().startToday(true);
  expect(useStudy.getState().session).toBeNull();
});

test('offline: a practice set keeps only reviews; a set of only new phrases is empty', () => {
  runScenario('offline');
  const learned = useStudy.getState().learned;
  const mixed = practiceQueue({ type: 'lesson', index: 3 });
  expect(mixed.length).toBe(0);
  const reviews = practiceQueue({ type: 'lesson', index: 0 });
  expect(reviews.length).toBeGreaterThan(0);
  expect(reviews.every((q) => q.kind === 'review' && learned.includes(q.phraseId))).toBe(true);
  expect(practiceQueue({ type: 'spot', id: 'tone2' })).toEqual([]);
  expect(prepareQueue({ type: 'spot', id: 'tone2' })).toBeNull();
  act(() => useProto.getState().setForced('offline', false));
  expect(practiceQueue({ type: 'spot', id: 'tone2' }).length).toBeGreaterThan(0);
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
  const learned = useStudy.getState().learned;
  click('Позже');
  expect(useVoice.getState().rerecord).toBe(false);
  expect(useVoice.getState().onboardingDone).toBe(true);
  expect(useVoice.getState().clone).toBe(before.clone);
  expect(useVoice.getState().consent).toBe(false);
  expect(useStudy.getState().learned).toBe(learned);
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
