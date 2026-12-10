import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { persistOptions } from './persist';

interface ClockState {
  offsetDays: number;
  nextDay(): void;
  reset(): void;
}

export const useClock = create<ClockState>()(
  persist(
    (set) => ({
      offsetDays: 0,
      nextDay: () => set((s) => ({ offsetDays: s.offsetDays + 1 })),
      reset: () => set({ offsetDays: 0 }),
    }),
    persistOptions<ClockState, { offsetDays: number }>('clock', () => ({ offsetDays: 0 }), (s) => ({ offsetDays: s.offsetDays })),
  ),
);

const pad = (n: number) => String(n).padStart(2, '0');
const fmt = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = (day: string) => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d);
};

/** Lokales Kalenderdatum + n Tage (ohne UTC-Umrechnung). */
export function addDays(day: string, n: number): string {
  const d = parse(day);
  d.setDate(d.getDate() + n);
  return fmt(d);
}

/** Anzahl Kalendertage a - b. */
export function diffDays(a: string, b: string): number {
  const [ya, ma, da] = a.split('-').map(Number);
  const [yb, mb, db] = b.split('-').map(Number);
  return Math.round((Date.UTC(ya, ma - 1, da) - Date.UTC(yb, mb - 1, db)) / 86400000);
}

export function todayDate(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + useClock.getState().offsetDays);
  return d;
}

export function today(): string {
  return fmt(todayDate());
}
