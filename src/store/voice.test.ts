import { useVoice, voiceLabel } from './voice';

beforeEach(() => useVoice.getState().reset());

test('initial state is first start', () => {
  expect(useVoice.getState()).toMatchObject({
    onboardingDone: false,
    step: 'welcome',
    clone: 'none',
    consent: false,
    createdAt: null,
    rerecord: false,
  });
});

test('clone lifecycle', () => {
  const v = useVoice.getState();
  v.giveConsent();
  expect(useVoice.getState().consent).toBe(true);
  v.startCreating();
  expect(useVoice.getState().clone).toBe('creating');
  v.finishCreating(new Date('2026-12-10T10:00:00Z'));
  expect(useVoice.getState()).toMatchObject({ clone: 'ready', createdAt: '2026-12-10T10:00:00.000Z', rerecord: false });
  v.completeOnboarding();
  expect(useVoice.getState().onboardingDone).toBe(true);
  v.deleteVoice();
  expect(useVoice.getState()).toMatchObject({ clone: 'none', createdAt: null, consent: false, onboardingDone: true });
});

test('startRerecord goes to the record step when consent is given', () => {
  useVoice.getState().setStep('ready');
  useVoice.getState().giveConsent();
  useVoice.getState().startRerecord();
  expect(useVoice.getState()).toMatchObject({ rerecord: true, step: 'record' });
});

test('startRerecord starts at consent when it is missing', () => {
  useVoice.getState().setStep('ready');
  useVoice.getState().startRerecord();
  expect(useVoice.getState()).toMatchObject({ rerecord: true, step: 'consent' });
});

test('voiceLabel', () => {
  expect(voiceLabel('ready')).toBe('clone');
  expect(voiceLabel('none')).toBe('sample');
  expect(voiceLabel('creating')).toBe('sample');
});
