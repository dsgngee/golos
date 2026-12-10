import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { persistOptions } from './persist';

export type ThemeSetting = 'light' | 'dark' | 'system';

export interface SettingsData {
  theme: ThemeSetting;
  sampleRate: 'slow' | 'normal';
  reminder: boolean;
  reminderTime: string;
}

export const defaultSettings: SettingsData = {
  theme: 'light',
  sampleRate: 'normal',
  reminder: true,
  reminderTime: '20:00',
};

interface SettingsState extends SettingsData {
  set<K extends keyof SettingsData>(k: K, v: SettingsData[K]): void;
  reset(): void;
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      ...defaultSettings,
      set: (k, v) => set({ [k]: v } as Partial<SettingsData>),
      reset: () => set({ ...defaultSettings }),
    }),
    persistOptions<SettingsState, SettingsData>('settings', () => ({ ...defaultSettings }), (s) => ({
      theme: s.theme,
      sampleRate: s.sampleRate,
      reminder: s.reminder,
      reminderTime: s.reminderTime,
    })),
  ),
);
