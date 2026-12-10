import { useSettings } from '../store/settings';
import { useUi } from '../store/ui';
import { useVoice } from '../store/voice';
import { top } from '../test/helpers';
import { useNav } from './navigation';
import { runScenario } from './scenarios';

test('reset returns nav, banner, voice and settings to first start', () => {
  useNav.getState().switchTab('profile');
  useUi.getState().showBanner({ title: 'x' });
  useVoice.getState().completeOnboarding();
  useSettings.getState().set('theme', 'dark');
  runScenario('reset');
  expect(useNav.getState().tab).toBe('today');
  expect(top('today')).toBe('today.home');
  expect(useUi.getState().banner).toBeNull();
  expect(useVoice.getState()).toMatchObject({ onboardingDone: false, setupStep: 'welcome', status: 'none' });
  expect(useSettings.getState().theme).toBe('light');
});
