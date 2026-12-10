import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { persistOptions } from './persist';

export type OnboardingStep = 'welcome' | 'goal' | 'level' | 'consent' | 'record' | 'creating' | 'ready';
export type CloneState = 'none' | 'creating' | 'ready';

interface VoiceData {
  onboardingDone: boolean;
  step: OnboardingStep;
  clone: CloneState;
  consent: boolean;
  createdAt: string | null;
  rerecord: boolean;
}

interface VoiceState extends VoiceData {
  setStep(s: OnboardingStep): void;
  giveConsent(): void;
  startCreating(): void;
  finishCreating(now?: Date): void;
  completeOnboarding(): void;
  startRerecord(): void;
  cancelRerecord(): void;
  deleteVoice(): void;
  reset(): void;
}

const initial = (): VoiceData => ({
  onboardingDone: false,
  step: 'welcome',
  clone: 'none',
  consent: false,
  createdAt: null,
  rerecord: false,
});

const dataKeys = Object.keys(initial()) as (keyof VoiceData)[];

/** Label of the audio source: the clone says «клон», everything else is a sample. */
export function voiceLabel(clone: CloneState): 'clone' | 'sample' {
  return clone === 'ready' ? 'clone' : 'sample';
}

export const useVoice = create<VoiceState>()(
  persist(
    (set) => ({
      ...initial(),
      setStep: (step) => set({ step }),
      giveConsent: () => set({ consent: true }),
      startCreating: () => set({ clone: 'creating' }),
      finishCreating: (now = new Date()) => set({ clone: 'ready', createdAt: now.toISOString(), rerecord: false }),
      completeOnboarding: () => set({ onboardingDone: true, rerecord: false }),
      // Ohne Einwilligung beginnt das Neuaufnehmen bei der Einwilligung.
      startRerecord: () => set((s) => ({ rerecord: true, step: s.consent ? 'record' : 'consent' })),
      cancelRerecord: () => set({ rerecord: false }),
      deleteVoice: () => set({ clone: 'none', createdAt: null, consent: false, rerecord: false }),
      reset: () => set(initial()),
    }),
    persistOptions<VoiceState, VoiceData>(
      'voice',
      initial,
      (s) => Object.fromEntries(dataKeys.map((k) => [k, s[k]])) as unknown as VoiceData,
    ),
  ),
);
