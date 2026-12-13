import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { MainShell } from '../../app/MainShell';
import { useNav } from '../../app/navigation';
import { runScenario } from '../../app/scenarios';
import { t } from '../../content/ru';
import { onboardingCloneText } from '../../data/onboarding';
import { courses } from '../../data/courses';
import { useClips } from '../../store/clips';
import { useClock, todayDate } from '../../store/clock';
import { useSettings } from '../../store/settings';
import { useStudy } from '../../store/study';
import { useVoice } from '../../store/voice';
import App from '../../app/App';
import { CREATING_MS } from '../onboarding/steps';

const speech = vi.hoisted(() => ({ speak: vi.fn(async () => {}) }));
vi.mock('../../audio/speech', () => ({ speak: speech.speak }));

beforeEach(() => {
  runScenario('reset');
  runScenario('ready');
  speech.speak.mockClear();
});
afterEach(() => vi.useRealTimers());

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const main = () => within(screen.getByRole('main'));
const confirmIn = (name: string) => fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name }));
const openProfile = (sub?: 'profile.voice' | 'profile.goal') => {
  useNav.getState().push({ name: 'profile.home' });
  if (sub) useNav.getState().push({ name: sub });
  return render(<MainShell />);
};

test('home shows rows, settings, the about sentence and the prototype menu', () => {
  openProfile();
  expect(screen.getByRole('heading', { name: 'Профиль', level: 1 })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Голос и приватность/ })).toHaveTextContent('готов');
  expect(screen.getByRole('button', { name: /Цель и уровень/ })).toBeInTheDocument();
  expect(screen.getByRole('radio', { name: 'Тёмная' })).toBeInTheDocument();
  expect(screen.getByRole('radio', { name: 'Как в системе' })).toBeInTheDocument();
  expect(screen.getByRole('radio', { name: 'Медленно' })).toBeInTheDocument();
  expect(screen.getByText('Есть 10 минут? Повторим пару фраз')).toBeInTheDocument();
  expect(
    screen.getByText('Слушайте материал своим голосом для повторения; для максимального запоминания комбинируйте с проговариванием вслух'),
  ).toBeInTheDocument();
  expect(screen.getByRole('region', { name: 'Прототип' })).toBeInTheDocument();
});

test('settings write to the settings store', () => {
  openProfile();
  fireEvent.click(screen.getByRole('radio', { name: 'Тёмная' }));
  expect(useSettings.getState().theme).toBe('dark');
  fireEvent.click(screen.getByRole('radio', { name: 'Медленно' }));
  expect(useSettings.getState().sampleRate).toBe('slow');
  fireEvent.click(screen.getByRole('switch', { name: 'Напоминание' }));
  expect(useSettings.getState().reminder).toBe(false);
});

test('rows open the voice and goal screens', () => {
  openProfile();
  click(/Голос и приватность/);
  expect(useNav.getState().stacks.today.at(-1)?.name).toBe('profile.voice');
});

test('voice: status, creation date on the prototype clock and the watermark sentence', () => {
  useClock.getState().nextDay();
  runScenario('ready');
  openProfile('profile.voice');
  expect(main().getByText('Клон: готов')).toBeInTheDocument();
  expect(main().getByText('создан сегодня')).toBeInTheDocument();
  expect(
    screen.getByText('Каждое аудио клона помечено цифровым водяным знаком — так его можно отличить от настоящей записи'),
  ).toBeInTheDocument();
});

test('createdAt of the ready scenario follows the prototype clock', () => {
  useClock.getState().nextDay();
  runScenario('ready');
  expect(new Date(useVoice.getState().createdAt!).getTime()).toBe(todayDate().getTime());
});

test('listening to the clone speaks the sample line with the clone voice', () => {
  openProfile('profile.voice');
  click(/Послушать клон/);
  expect(speech.speak).toHaveBeenCalledWith(onboardingCloneText, { voice: 'clone', rate: 'normal' });
});

test('no clone: status «не создан», no listen button, rerecord stays', () => {
  runScenario('cloneNone');
  openProfile('profile.voice');
  expect(main().getByText('Клон: не создан')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Послушать клон/ })).toBeNull();
  expect(screen.getByRole('button', { name: 'Перезаписать голос' })).toBeInTheDocument();
});

test('delete voice after confirmation: clone none and «Создайте свой голос» on Today', () => {
  openProfile('profile.voice');
  click('Удалить голос');
  expect(useVoice.getState().clone).toBe('ready');
  confirmIn('Удалить голос');
  expect(useVoice.getState().clone).toBe('none');
  expect(main().getByText('Клон: не создан')).toBeInTheDocument();
  act(() => useNav.getState().switchTab('today'));
  expect(screen.getByText('Создайте свой голос')).toBeInTheDocument();
});

test('delete all recordings after confirmation clears clips and the diary seed', () => {
  openProfile('profile.voice');
  const clear = vi.spyOn(useClips.getState(), 'clearAll');
  click('Удалить все мои записи');
  expect(useStudy.getState().diarySeedCleared).toBe(false);
  confirmIn('Удалить все мои записи');
  expect(useStudy.getState().diarySeedCleared).toBe(true);
  expect(clear).toHaveBeenCalled();
});

test('goal «Работа» switches the course', () => {
  openProfile('profile.goal');
  click('Работа');
  expect(useStudy.getState().goal).toBe('work');
  act(() => useNav.getState().switchTab('course'));
  expect(main().getByText(courses.work.title)).toBeInTheDocument();
});

test('level HSK 3 shows «Готовность к HSK 3» at 30 %', () => {
  openProfile('profile.goal');
  click('HSK 3');
  expect(useStudy.getState().level).toBe(3);
  act(() => useNav.getState().switchTab('progress'));
  expect(main().getByText('Готовность к HSK 3')).toBeInTheDocument();
  expect(main().getByText('30 %')).toBeInTheDocument();
});

test('rerecord shows the record step and returns to the profile with a ready clone', async () => {
  vi.useFakeTimers();
  useNav.getState().push({ name: 'profile.home' });
  useNav.getState().push({ name: 'profile.voice' });
  render(<App />);
  click('Перезаписать голос');
  expect(screen.getByText(t.onboarding.recordTitle)).toBeInTheDocument();
  act(() => {
    useVoice.getState().startCreating();
    useVoice.getState().setStep('creating');
  });
  await act(async () => {
    vi.advanceTimersByTime(CREATING_MS + 10);
  });
  expect(useVoice.getState().clone).toBe('ready');
  expect(useVoice.getState().rerecord).toBe(false);
  expect(screen.getByRole('button', { name: 'Перезаписать голос' })).toBeInTheDocument();
});
