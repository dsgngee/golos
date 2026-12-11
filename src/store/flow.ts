import { create } from 'zustand';
import type { ListenSource } from '../features/listen/sources';

export type SessionSource =
  | { type: 'today'; extra?: boolean }
  | { type: 'scenario'; id: string }
  | { type: 'lesson'; index: number }
  | { type: 'spot'; id: string }
  // Alle schwierigen Stellen auf einmal, je eine Beispielphrase (Einstieg von «Сегодня»).
  | { type: 'spots' }
  | { type: 'material'; id: string };

export type Flow =
  | { kind: 'session'; source: SessionSource }
  | { kind: 'listen'; source?: ListenSource }
  | { kind: 'dialog'; id: string }
  | { kind: 'spot'; id: string }
  | { kind: 'addMaterial' };

interface FlowState {
  flow: Flow | null;
  open(f: Flow): void;
  close(): void;
}

export const useFlow = create<FlowState>()((set) => ({
  flow: null,
  open: (flow) => set({ flow }),
  close: () => set({ flow: null }),
}));
