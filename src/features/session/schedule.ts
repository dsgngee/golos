import type { Course } from '../../data/types';
import { addDays } from '../../store/clock';

export const INTERVALS_DAYS = [1, 3, 7, 14, 30, 90] as const;
export const NEW_PER_SESSION = 6;
export const EXTRA_NEW = 5;

export interface ReviewState {
  stage: number;
  due: string;
}

export type ItemKind = 'new' | 'review';
export interface QueueItem {
  phraseId: string;
  kind: ItemKind;
}

export function nextReview(prev: ReviewState | undefined, finalGrade: 'good' | 'work', today: string): ReviewState {
  const stage = finalGrade === 'good' ? (prev ? Math.min(prev.stage + 1, 5) : 0) : 0;
  return { stage, due: addDays(today, INTERVALS_DAYS[stage]) };
}

export function dueIds(review: Record<string, ReviewState>, today: string): string[] {
  return Object.entries(review)
    .filter(([, r]) => r.due <= today)
    .sort(([ia, a], [ib, b]) => (a.due < b.due ? -1 : a.due > b.due ? 1 : ia < ib ? -1 : ia > ib ? 1 : 0))
    .map(([id]) => id);
}

export function composeToday(input: {
  review: Record<string, ReviewState>;
  learned: string[];
  course: Course;
  lessonIndex: number;
  today: string;
  offline: boolean;
  extra?: boolean;
}): QueueItem[] {
  const { review, learned, course, lessonIndex, today, offline, extra } = input;
  const queue: QueueItem[] = extra ? [] : dueIds(review, today).map((phraseId) => ({ phraseId, kind: 'review' as const }));
  if (offline) return queue;
  const known = new Set(learned);
  const limit = extra ? EXTRA_NEW : NEW_PER_SESSION;
  let added = 0;
  for (const lesson of course.lessons.slice(lessonIndex)) {
    for (const id of lesson.phraseIds) {
      if (added >= limit) return queue;
      if (known.has(id)) continue;
      queue.push({ phraseId: id, kind: 'new' });
      added++;
    }
  }
  return queue;
}
