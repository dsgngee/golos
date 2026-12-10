import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { seedMaterials } from '../data/materials';
import type { Material } from '../data/types';
import { persistOptions } from './persist';

interface MaterialsData {
  added: Material[];
}

interface MaterialsState extends MaterialsData {
  add(m: Material): void;
  reset(): void;
}

export const useMaterials = create<MaterialsState>()(
  persist(
    (set) => ({
      added: [],
      add: (m) => set((s) => ({ added: [...s.added, m] })),
      reset: () => set({ added: [] }),
    }),
    persistOptions<MaterialsState, MaterialsData>('materials', () => ({ added: [] }), (s) => ({ added: s.added })),
  ),
);

export function allMaterials(): Material[] {
  return [...seedMaterials, ...useMaterials.getState().added];
}
