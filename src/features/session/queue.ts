import { courses } from '../../data/courses';
import { spots } from '../../data/progress';
import { scenarios } from '../../data/scenarios';
import { today } from '../../store/clock';
import type { SessionSource } from '../../store/flow';
import { allMaterials } from '../../store/materials';
import { useStudy } from '../../store/study';
import type { QueueItem } from './schedule';

export type SessionTarget = 'today' | 'practice';

function phraseIdsFor(source: Exclude<SessionSource, { type: 'today' }>): string[] {
  switch (source.type) {
    case 'scenario':
      return scenarios.find((s) => s.id === source.id)?.phraseIds ?? [];
    case 'lesson':
      return courses[useStudy.getState().goal].lessons[source.index]?.phraseIds ?? [];
    case 'material':
      return allMaterials().find((m) => m.id === source.id)?.phraseIds ?? [];
    case 'spot':
      return spots.find((s) => s.id === source.id)?.phraseIds ?? [];
  }
}

/** Übungs-Queue: Gelerntes als Wiederholung, der Rest neu; schwierige Stellen immer neu. */
export function practiceQueue(source: Exclude<SessionSource, { type: 'today' }>): QueueItem[] {
  const ids = phraseIdsFor(source);
  if (source.type === 'spot') return ids.map((phraseId) => ({ phraseId, kind: 'new' }));
  const learned = new Set(useStudy.getState().learned);
  return ids.map((phraseId) => ({ phraseId, kind: learned.has(phraseId) ? 'review' : 'new' }));
}

/**
 * Bereitet die Queue vor und liefert den Slot im Lernstand. `null` heißt: nichts zu üben,
 * es wird keine leere Sitzung geöffnet. Übungen berühren den Slot `session` nie.
 */
export function prepareQueue(source: SessionSource): SessionTarget | null {
  const study = useStudy.getState();
  if (source.type === 'today') {
    if (!study.session || study.session.day !== today()) study.startToday(source.extra ?? false);
    return (useStudy.getState().session?.queue.length ?? 0) > 0 ? 'today' : null;
  }
  const queue = practiceQueue(source);
  if (queue.length === 0) return null;
  study.startPractice(queue);
  return 'practice';
}
