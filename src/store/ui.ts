import { create } from 'zustand';

export interface BannerData {
  title: string;
  body?: string;
}

interface UiState {
  banner: BannerData | null;
  /** Aktives Segment auf «Прогресс»; wird nicht gespeichert. */
  progressSegment: 'map' | 'diary';
  /** Hinweis «Нет сети» wird einmal pro App-Sitzung gezeigt; nicht gespeichert. */
  offlineNoticeShown: boolean;
  setProgressSegment(s: 'map' | 'diary'): void;
  showBanner(b: BannerData): void;
  hideBanner(): void;
}

export const useUi = create<UiState>()((set) => ({
  banner: null,
  progressSegment: 'map',
  offlineNoticeShown: false,
  setProgressSegment: (progressSegment) => set({ progressSegment }),
  showBanner: (banner) => set({ banner }),
  hideBanner: () => set({ banner: null }),
}));
