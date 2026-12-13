import { create } from 'zustand';

/** Das Profil ist kein Tab mehr: Es liegt im Stack von `today` (Zahnrad oben rechts). */
export type TabId = 'today' | 'course' | 'chat' | 'progress';

export type ScreenName =
  | 'today.home'
  | 'course.home'
  | 'course.lessons'
  | 'course.scenario'
  | 'course.material'
  | 'chat.home'
  | 'progress.home'
  | 'profile.home'
  | 'profile.voice'
  | 'profile.goal';

export interface Screen {
  name: ScreenName;
  params?: Record<string, string>;
}

export const TABS: readonly TabId[] = ['today', 'course', 'chat', 'progress'];

const roots: Record<TabId, Screen> = {
  today: { name: 'today.home' },
  course: { name: 'course.home' },
  chat: { name: 'chat.home' },
  progress: { name: 'progress.home' },
};

const initialStacks = (): Record<TabId, Screen[]> => ({
  today: [roots.today],
  course: [roots.course],
  chat: [roots.chat],
  progress: [roots.progress],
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
