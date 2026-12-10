import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { persistOptions } from './persist';

export type VariantKey = 'progressMap';
export const VARIANTS: Record<VariantKey, readonly string[]> = { progressMap: ['A', 'B', 'C'] };

export type ForcedKey = 'micDenied' | 'recordError' | 'forceUnrecognized' | 'offline';

interface ProtoData {
  variants: Record<VariantKey, string>;
}

interface ProtoState extends ProtoData, Record<ForcedKey, boolean> {
  setVariant(k: VariantKey, v: string): void;
  setForced(k: ForcedKey, v: boolean): void;
  clearForced(): void;
  resetVariants(): void;
}

const initialVariants = (): ProtoData => ({ variants: { progressMap: 'C' } });
const noForced: Record<ForcedKey, boolean> = { micDenied: false, recordError: false, forceUnrecognized: false, offline: false };

export const useProto = create<ProtoState>()(
  persist(
    (set) => ({
      ...initialVariants(),
      ...noForced,
      setVariant: (k, v) => set((s) => ({ variants: { ...s.variants, [k]: v } })),
      setForced: (k, v) => set({ [k]: v } as Partial<ProtoState>),
      clearForced: () => set({ ...noForced }),
      resetVariants: () => set(initialVariants()),
    }),
    persistOptions<ProtoState, ProtoData>('proto', initialVariants, (s) => ({ variants: s.variants })),
  ),
);

export function useVariant(k: VariantKey): string {
  return useProto((s) => s.variants[k]);
}
