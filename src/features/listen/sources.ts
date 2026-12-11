import { estimateMs } from '../../audio/estimate';
import { courses } from '../../data/courses';
import { phrases } from '../../data/phrases';
import { scenarios } from '../../data/scenarios';
import { today } from '../../store/clock';
import { allMaterials } from '../../store/materials';
import { useProto } from '../../store/proto';
import { useStudy } from '../../store/study';
import { dueIds } from '../session/schedule';

/** Woher die passive Wiederholung ihre Phrasen nimmt. Standard ist die Auswahl des Tages. */
export type ListenSource =
  | { type: 'today' }
  | { type: 'lesson'; index: number }
  | { type: 'scenario'; id: string }
  | { type: 'material'; id: string };

/** Pause nach jeder Phrase, relativ zur geschätzten Sprechdauer: Zeit zum Nachsprechen. */
export const PAUSE_FACTOR = 1.5;
/** Obergrenze nur für die Auswahl des Tages. Ein gewählter Inhalt läuft vollständig. */
export const TODAY_MAX = 12;

const known = () => new Set(phrases.map((p) => p.id));

/** Heute fällige Wiederholungen zuerst, dann die zuletzt gelernten Phrasen. */
function todayIds(): string[] {
  const { review, learned } = useStudy.getState();
  const ok = known();
  const out: string[] = [];
  for (const id of [...dueIds(review, today()), ...[...learned].reverse()]) {
    if (ok.has(id) && !out.includes(id)) out.push(id);
    if (out.length === TODAY_MAX) break;
  }
  return out;
}

function rawIds(source: ListenSource): string[] {
  switch (source.type) {
    case 'today':
      return todayIds();
    case 'lesson':
      return courses[useStudy.getState().goal].lessons[source.index]?.phraseIds ?? [];
    case 'scenario':
      return scenarios.find((s) => s.id === source.id)?.phraseIds ?? [];
    case 'material':
      return allMaterials().find((m) => m.id === source.id)?.phraseIds ?? [];
  }
}

/**
 * Phrasen einer Quelle in ihrer Reihenfolge. Ohne Netz (Prototyp-Zustand `offline`) bleiben
 * nur schon gelernte Phrasen, wie in Sitzung und Übungen: neue Phrasen sind dann gesperrt.
 */
export function listenIds(source: ListenSource): string[] {
  const ok = known();
  const ids = [...new Set(rawIds(source))].filter((id) => ok.has(id));
  if (source.type === 'today' || !useProto.getState().offline) return ids;
  const learned = new Set(useStudy.getState().learned);
  return ids.filter((id) => learned.has(id));
}

/** Phrasen, die noch nie in einer Sitzung gesprochen wurden. Grundlage für den ehrlichen Hinweis. */
export function unpracticedCount(ids: string[]): number {
  const learned = new Set(useStudy.getState().learned);
  return ids.filter((id) => !learned.has(id)).length;
}

/** Geschätzte Dauer in ganzen Minuten (mindestens 1): Sprechen im gewählten Tempo plus Pause. */
export function listenMinutes(hanzi: string[], rate: 'slow' | 'normal'): number {
  const speakFactor = rate === 'slow' ? 1 / 0.75 : 1;
  const ms = hanzi.reduce((sum, text) => sum + estimateMs(text) * (speakFactor + PAUSE_FACTOR), 0);
  return Math.max(1, Math.ceil(ms / 60_000));
}

export interface SourceOption {
  source: ListenSource;
  label: string;
  count: number;
}

export interface SourceGroup {
  /** Leer für die Auswahl des Tages, die ohne Überschrift oben steht. */
  title: string;
  options: SourceOption[];
}

export const sameSource = (a: ListenSource, b: ListenSource) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Alle wählbaren Quellen, gruppiert wie im Kurs-Tab. Lektionen nur bis zur aktuellen,
 * gesperrte bleiben gesperrt. Quellen ohne Phrasen erscheinen nicht.
 */
export function sourceGroups(labels: { today: string; course: string; scenarios: string; materials: string; lesson(n: number, title: string): string }): SourceGroup[] {
  const study = useStudy.getState();
  const option = (source: ListenSource, label: string): SourceOption => ({ source, label, count: listenIds(source).length });
  const lessons = courses[study.goal].lessons
    .map((l, i) => ({ l, i }))
    .filter(({ i }) => i <= study.lessonIndex)
    .map(({ l, i }) => option({ type: 'lesson', index: i }, labels.lesson(i + 1, l.title)));
  const groups: SourceGroup[] = [
    { title: '', options: [option({ type: 'today' }, labels.today)] },
    { title: labels.course, options: lessons },
    { title: labels.scenarios, options: scenarios.map((s) => option({ type: 'scenario', id: s.id }, s.title)) },
    { title: labels.materials, options: allMaterials().map((m) => option({ type: 'material', id: m.id }, m.title)) },
  ];
  return groups
    .map((g) => ({ ...g, options: g.options.filter((o) => o.source.type === 'today' || o.count > 0) }))
    .filter((g) => g.options.length > 0);
}

/** Anzeigename einer Quelle für die Quellenzeile im Player. */
export function sourceLabel(source: ListenSource, labels: { today: string; lesson(n: number, title: string): string }): string {
  switch (source.type) {
    case 'today':
      return labels.today;
    case 'lesson': {
      const lesson = courses[useStudy.getState().goal].lessons[source.index];
      return lesson ? labels.lesson(source.index + 1, lesson.title) : labels.today;
    }
    case 'scenario':
      return scenarios.find((s) => s.id === source.id)?.title ?? labels.today;
    case 'material':
      return allMaterials().find((m) => m.id === source.id)?.title ?? labels.today;
  }
}
