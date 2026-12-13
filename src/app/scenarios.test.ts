import { useClock, today } from '../store/clock';
import { useSettings } from '../store/settings';
import { isMissedDay, todayStatus, useStudy } from '../store/study';
import { useUi } from '../store/ui';
import { useVoice } from '../store/voice';
import { useProto } from '../store/proto';
import { useClips } from '../store/clips';
import { useMaterials } from '../store/materials';
import { useFlow } from '../store/flow';
import { top } from '../test/helpers';
import { useNav } from './navigation';
import { SCENARIOS, runScenario } from './scenarios';

beforeEach(() => runScenario('reset'));

test('scenario order', () => {
  expect(SCENARIOS.slice(0, 3)).toEqual(['reset', 'nextDay', 'ready']);
  expect(SCENARIOS).toHaveLength(12);
});

test('reset returns everything to first start', () => {
  useNav.getState().push({ name: 'profile.home' });
  useUi.getState().showBanner({ title: 'x' });
  useVoice.getState().completeOnboarding();
  useSettings.getState().set('theme', 'dark');
  useClock.getState().nextDay();
  useProto.getState().setVariant('progressMap', 'A');
  runScenario('reset');
  expect(useNav.getState().tab).toBe('today');
  expect(top('today')).toBe('today.home');
  expect(useUi.getState().banner).toBeNull();
  expect(useVoice.getState()).toMatchObject({ onboardingDone: false, step: 'welcome', clone: 'none' });
  expect(useSettings.getState().theme).toBe('light');
  expect(useClock.getState().offsetDays).toBe(0);
  expect(useProto.getState().variants.progressMap).toBe('C');
  expect(useMaterials.getState().added).toEqual([]);
});

test('ready seeds an experienced learner', () => {
  useSettings.getState().set('theme', 'dark');
  runScenario('ready');
  expect(useVoice.getState()).toMatchObject({ clone: 'ready', onboardingDone: true });
  expect(todayStatus(useStudy.getState(), today()).newCount).toBe(6);
  expect(useSettings.getState().theme).toBe('dark');
  expect(useFlow.getState().flow).toBeNull();
});

test('nextDay moves the clock by one day and switches to «Сегодня», keeping the learner state', () => {
  runScenario('ready');
  const learned = useStudy.getState().learned;
  useNav.getState().push({ name: 'profile.home' });
  const before = useClock.getState().offsetDays;
  runScenario('nextDay');
  expect(useClock.getState().offsetDays).toBe(before + 1);
  expect(useNav.getState().tab).toBe('today');
  expect(top('today')).toBe('today.home');
  expect(useStudy.getState().learned).toBe(learned);
  expect(useVoice.getState().clone).toBe('ready');
});

test('missedDay', () => {
  runScenario('missedDay');
  expect(isMissedDay(useStudy.getState(), today())).toBe(true);
});

test('dataDeleted', () => {
  runScenario('dataDeleted');
  expect(useVoice.getState().clone).toBe('none');
  expect(useStudy.getState().diarySeedCleared).toBe(true);
  expect(useClips.getState().clips).toEqual([]);
});

test('sessionDone', () => {
  runScenario('sessionDone');
  expect(todayStatus(useStudy.getState(), today()).kind).toBe('done');
});

test('forced states', () => {
  runScenario('micDenied');
  expect(useProto.getState().micDenied).toBe(true);
  expect(useVoice.getState().clone).toBe('ready');
  runScenario('offline');
  expect(useProto.getState()).toMatchObject({ offline: true, micDenied: false });
  runScenario('recordError');
  expect(useProto.getState().recordError).toBe(true);
  runScenario('forceUnrecognized');
  expect(useProto.getState().forceUnrecognized).toBe(true);
});

test('clone scenarios', () => {
  runScenario('cloneNone');
  expect(useVoice.getState()).toMatchObject({ clone: 'none', onboardingDone: true });
  runScenario('cloneCreating');
  expect(useVoice.getState().clone).toBe('creating');
});
