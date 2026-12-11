import { courses } from '../../data/courses';
import { hardSpots, spots } from '../../data/progress';
import { scenarios } from '../../data/scenarios';
import type { SessionSource } from '../../store/flow';
import { allMaterials } from '../../store/materials';
import { useProto } from '../../store/proto';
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
    case 'spots':
      // Die erste Phrase jeder Stelle ist ihr Beispiel; doppelte nur einmal.
      return [...new Set(hardSpots().map((s) => s.phraseIds[0]))];
  }
}

/**
 * Übungs-Queue: Gelerntes als Wiederholung, der Rest neu; schwierige Stellen (einzeln oder alle) immer neu.
 * Ohne Netz (Prototyp-Zustand `offline`) entfallen neue Phrasen, nur Wiederholungen bleiben.
 */
export function practiceQueue(source: Exclude<SessionSource, { type: 'today' }>): QueueItem[] {
  const ids = phraseIdsFor(source);
  const learned = new Set(useStudy.getState().learned);
  const queue: QueueItem[] = ids.map((phraseId) => ({ phraseId, kind: source.type !== 'spot' && source.type !== 'spots' && learned.has(phraseId) ? 'review' : 'new' }));
  return useProto.getState().offline ? queue.filter((q) => q.kind !== 'new') : queue;
}

/**
 * Bereitet die Queue vor und liefert den Slot im Lernstand. `null` heißt: nichts zu üben,
 * es wird keine leere Sitzung geöffnet. Übungen berühren den Slot `session` nie.
 */
export function prepareQueue(source: SessionSource): SessionTarget | null {
  const study = useStudy.getState();
  if (source.type === 'today') {
    // startToday behält eine laufende Tagessitzung und ersetzt eine fertige nur für «extra».
    study.startToday(source.extra ?? false);
    return (useStudy.getState().session?.queue.length ?? 0) > 0 ? 'today' : null;
  }
  const queue = practiceQueue(source);
  if (queue.length === 0) return null;
  study.startPractice(queue);
  return 'practice';
}
