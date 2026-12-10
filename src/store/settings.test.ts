import { useSettings } from './settings';

beforeEach(() => useSettings.getState().reset());

test('settings defaults', () => {
  const s = useSettings.getState();
  expect({ theme: s.theme, sampleRate: s.sampleRate, reminder: s.reminder, reminderTime: s.reminderTime }).toEqual({
    theme: 'light',
    sampleRate: 'normal',
    reminder: true,
    reminderTime: '20:00',
  });
});

test('set changes one setting', () => {
  useSettings.getState().set('sampleRate', 'slow');
  expect(useSettings.getState().sampleRate).toBe('slow');
});
