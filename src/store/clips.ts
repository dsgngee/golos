import { create } from 'zustand';

export interface Clip {
  id: string;
  phraseId: string;
  url: string;
  durationMs: number;
  day: string;
  at: number;
}

interface ClipsState {
  clips: Clip[];
  add(c: Omit<Clip, 'id'>): string;
  forPhrase(id: string): Clip[];
  clearAll(): void;
}

let counter = 0;

/** Recordings live only in memory (blob URLs); they are never persisted. */
export const useClips = create<ClipsState>()((set, get) => ({
  clips: [],
  add: (c) => {
    const id = `clip-${++counter}`;
    set((s) => ({ clips: [...s.clips, { ...c, id }] }));
    return id;
  },
  forPhrase: (id) => get().clips.filter((c) => c.phraseId === id),
  clearAll: () => {
    get().clips.forEach((c) => URL.revokeObjectURL(c.url));
    set({ clips: [] });
  },
}));
