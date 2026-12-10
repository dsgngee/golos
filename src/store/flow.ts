import { create } from 'zustand';

export type SessionSource =
  | { type: 'today'; extra?: boolean }
  | { type: 'scenario'; id: string }
  | { type: 'lesson'; index: number }
  | { type: 'spot'; id: string }
  | { type: 'material'; id: string };

export type Flow =
  | { kind: 'session'; source: SessionSource }
  | { kind: 'listen' }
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
