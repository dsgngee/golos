import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { courses } from '../data/courses';
import type { GoalId, HskLevel } from '../data/types';
import { composeToday, nextReview, type QueueItem, type ReviewState } from '../features/session/schedule';
import { addDays, diffDays, today } from './clock';
import { persistOptions } from './persist';
import { useProto } from './proto';

export interface Session {
  day: string;
  queue: QueueItem[];
  done: number;
  extra: boolean;
}

interface StudyData {
  goal: GoalId;
  level: HskLevel;
  lessonIndex: number;
  review: Record<string, ReviewState>;
  learned: string[];
  lastActiveDay: string | null;
  diarySeedCleared: boolean;
  session: Session | null;
  practice: Session | null;
  completedDay: string | null;
}

interface StudyState extends StudyData {
  seedExperienced(today: string, goal?: GoalId, level?: HskLevel): void;
  startToday(extra?: boolean): void;
  startPractice(queue: QueueItem[]): void;
  completeItem(phraseId: string, finalGrade: 'good' | 'work', target?: 'today' | 'practice'): void;
  endSession(target?: 'today' | 'practice'): void;
  setGoal(g: GoalId): void;
  setLevel(l: HskLevel): void;
  clearDiarySeed(): void;
  reset(): void;
}

const initial = (): StudyData => ({
  goal: 'hsk',
  level: 1,
  lessonIndex: 0,
  review: {},
  learned: [],
  lastActiveDay: null,
  diarySeedCleared: false,
  session: null,
  practice: null,
  completedDay: null,
});

const KEYS: (keyof StudyData)[] = ['goal', 'level', 'lessonIndex', 'review', 'learned', 'lastActiveDay', 'diarySeedCleared', 'session', 'practice', 'completedDay'];

export const useStudy = create<StudyState>()(
  persist(
    (set, get) => ({
      ...initial(),
      seedExperienced: (day, goal, level) => {
        const g = goal ?? get().goal;
        const ids = courses[g].lessons.slice(0, 3).flatMap((l) => l.phraseIds);
        const review: Record<string, ReviewState> = {};
        ids.forEach((id, i) => {
          // Die ersten 4 sind heute fällig, der Rest verteilt sich deterministisch auf 1–6 Tage.
          const due = i < 4 ? day : addDays(day, 1 + ((i - 4) % 6));
          review[id] = { stage: i < 4 ? 1 + (i % 2) : 1 + Math.floor(i / 4), due };
        });
        set({
          ...initial(),
          goal: g,
          level: level ?? get().level,
          lessonIndex: 3,
          learned: ids,
          review,
          lastActiveDay: addDays(day, -1),
          diarySeedCleared: get().diarySeedCleared,
          session: null,
        });
      },
      startToday: (extra = false) => {
        const s = get();
        const day = today();
        const current = s.session && s.session.day === day ? s.session : null;
        // Eine laufende Tagessitzung bleibt; eine fertige wird nur durch eine Zusatzsitzung ersetzt.
        if (current && current.done < current.queue.length) return;
        if ((current || s.completedDay === day) && !extra) return;
        const queue = composeToday({ review: s.review, learned: s.learned, course: courses[s.goal], lessonIndex: s.lessonIndex, today: day, offline: useProto.getState().offline, extra });
        if (queue.length === 0) return;
        set({ session: { day, queue, done: 0, extra } });
      },
      startPractice: (queue) => set({ practice: { day: today(), queue, done: 0, extra: false } }),
      completeItem: (phraseId, finalGrade, target = 'today') => {
        const s = get();
        const day = today();
        const review = { ...s.review, [phraseId]: nextReview(s.review[phraseId], finalGrade, day) };
        const learned = s.learned.includes(phraseId) ? s.learned : [...s.learned, phraseId];
        const bump = (x: Session | null) => (x ? { ...x, done: Math.min(x.done + 1, x.queue.length) } : x);
        const lessons = courses[s.goal].lessons;
        const last = lessons.reduce((m, l, i) => (l.phraseIds.length > 0 ? i : m), 0);
        const known = new Set(learned);
        let lessonIndex = s.lessonIndex;
        while (lessonIndex < last && lessons[lessonIndex].phraseIds.every((id) => known.has(id))) lessonIndex++;
        set({
          review,
          learned,
          lessonIndex,
          lastActiveDay: day,
          ...(target === 'today' ? { session: bump(s.session) } : { practice: bump(s.practice) }),
        });
      },
      endSession: (target = 'today') => {
        const s = get();
        if (target === 'practice') return set({ practice: null });
        set({ session: null, completedDay: s.session ? s.session.day : s.completedDay });
      },
      setGoal: (goal) => set({ goal }),
      setLevel: (level) => set({ level }),
      clearDiarySeed: () => set({ diarySeedCleared: true }),
      reset: () => set(initial()),
    }),
    persistOptions<StudyState, StudyData>('study', initial, (s) => Object.fromEntries(KEYS.map((k) => [k, s[k]])) as unknown as StudyData),
  ),
);

export interface TodayStatus {
  kind: 'fresh' | 'inProgress' | 'done';
  newCount: number;
  reviewCount: number;
  done: number;
  total: number;
  nextDue: string | null;
  extraAvailable: boolean;
}

/** `offline` (Prototyp-Zustand «Нет сети»): keine neuen Phrasen, auch keine Zusatzsitzung. */
export function todayStatus(s: StudyData, day: string, offline = useProto.getState().offline): TodayStatus {
  let nextDue: string | null = null;
  for (const r of Object.values(s.review)) if (r.due > day && (nextDue === null || r.due < nextDue)) nextDue = r.due;
  const hasSession = s.session !== null && s.session.day === day;
  const queue = hasSession
    ? s.session!.queue
    : composeToday({ review: s.review, learned: s.learned, course: courses[s.goal], lessonIndex: s.lessonIndex, today: day, offline });
  const extraAvailable =
    composeToday({ review: s.review, learned: s.learned, course: courses[s.goal], lessonIndex: s.lessonIndex, today: day, offline, extra: true }).length > 0;
  if (!hasSession && s.completedDay === day) {
    return { kind: 'done', newCount: 0, reviewCount: 0, done: 0, total: 0, nextDue, extraAvailable };
  }
  const done = hasSession ? s.session!.done : 0;
  const total = queue.length;
  const newCount = queue.filter((q) => q.kind === 'new').length;
  const kind = total === 0 || (hasSession && done >= total) ? 'done' : hasSession && done > 0 ? 'inProgress' : 'fresh';
  return { kind, newCount, reviewCount: total - newCount, done, total, nextDue, extraAvailable };
}

export function isMissedDay(s: StudyData, day: string): boolean {
  return s.lastActiveDay !== null && diffDays(day, s.lastActiveDay) >= 2;
}
