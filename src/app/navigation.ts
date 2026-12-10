import { create } from 'zustand';

export type TabId = 'today' | 'course' | 'progress' | 'profile';

export type ScreenName =
  | 'today.home'
  | 'course.home'
  | 'course.lessons'
  | 'course.scenario'
  | 'course.material'
  | 'progress.home'
  | 'profile.home'
  | 'profile.voice'
  | 'profile.goal';

export interface Screen {
  name: ScreenName;
  params?: Record<string, string>;
}

export const TABS: readonly TabId[] = ['today', 'course', 'progress', 'profile'];

const roots: Record<TabId, Screen> = {
  today: { name: 'today.home' },
  course: { name: 'course.home' },
  progress: { name: 'progress.home' },
  profile: { name: 'profile.home' },
};

const initialStacks = (): Record<TabId, Screen[]> => ({
  today: [roots.today],
  course: [roots.course],
  progress: [roots.progress],
  profile: [roots.profile],
});

interface NavState {
  tab: TabId;
  stacks: Record<TabId, Screen[]>;
  switchTab(t: TabId): void;
  push(s: Screen): void;
  pop(): void;
  popToRoot(tab?: TabId): void;
  reset(): void;
}

export const useNav = create<NavState>()((set, get) => ({
  tab: 'today',
  stacks: initialStacks(),
  switchTab: (t) => (get().tab === t ? get().popToRoot(t) : set({ tab: t })),
  push: (s) => {
    const { tab, stacks } = get();
    set({ stacks: { ...stacks, [tab]: [...stacks[tab], s] } });
  },
  pop: () => {
    const { tab, stacks } = get();
    if (stacks[tab].length <= 1) return;
    set({ stacks: { ...stacks, [tab]: stacks[tab].slice(0, -1) } });
  },
  popToRoot: (t) => {
    const tab = t ?? get().tab;
    set({ stacks: { ...get().stacks, [tab]: [roots[tab]] } });
  },
  reset: () => set({ tab: 'today', stacks: initialStacks() }),
}));
