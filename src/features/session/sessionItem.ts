import { create } from 'zustand';
import type { ItemState } from './machine';

/** Ergebnis eines abgeschlossenen Items, nur für den Abschluss der laufenden Sitzung. */
export interface ItemResult {
  phraseId: string;
  firstGrade?: ItemState['firstGrade'];
  finalGrade: 'good' | 'work';
  correctionTries: number;
  clipIds: string[];
}

interface SessionItemState {
  item: ItemState | null;
  results: ItemResult[];
  startedAt: number;
  set(item: ItemState | null): void;
  /** Für Dev-Hooks und Tests: Zwischenzustände direkt setzen. */
  setItem(partial: Partial<ItemState>): void;
  addResult(r: ItemResult): void;
  reset(): void;
}

/**
 * Zustand des aktuellen Items. Bewusst nicht persistiert: Nach dem Neuladen beginnt
 * das aktuelle Item wieder bei Schritt 1 (Review Focus 3).
 */
export const useSessionItem = create<SessionItemState>()((set) => ({
  item: null,
  results: [],
  startedAt: Date.now(),
  set: (item) => set({ item }),
  setItem: (partial) => set((s) => (s.item ? { item: { ...s.item, ...partial } } : s)),
  addResult: (r) => set((s) => ({ results: [...s.results, r] })),
  reset: () => set({ item: null, results: [], startedAt: Date.now() }),
}));
