import type { Grade, Phrase } from '../../data/types';
import type { ItemKind, QueueItem } from './schedule';

export type StepId = 'context' | 'listen' | 'speak' | 'reveal' | 'analysis' | 'correction' | 'final' | 'next';

export const STEPS_NEW: StepId[] = ['context', 'listen', 'speak', 'analysis', 'correction', 'final', 'next'];
export const STEPS_REVIEW: StepId[] = ['context', 'speak', 'reveal', 'analysis', 'correction', 'final', 'next'];
export const CORRECTION_TRIES = 3;
/**
 * Ab so vielen nicht erkannten Aufnahmen in Folge (im selben Schritt) bietet der Prototyp `t.session.continueWithout` an.
 * Ein Aufnahmefehler bietet den Weg sofort an. So bleibt der Ablauf auch bei falscher Stille bedienbar.
 */
export const SKIP_AFTER_UNRECOGNIZED = 2;

export interface ItemState {
  phraseId: string;
  kind: ItemKind;
  step: StepId;
  usedHint: boolean;
  firstGrade?: Grade;
  finalGrade?: 'good' | 'work';
  lastGrade?: Grade;
  correctionTries: number;
  clipIds: string[];
}

export type ItemEvent =
  | { type: 'next' }
  | { type: 'hint' }
  | { type: 'recorded'; silent: boolean; clipId?: string }
  | { type: 'restart' };

export function initItem(q: QueueItem): ItemState {
  return { phraseId: q.phraseId, kind: q.kind, step: 'context', usedHint: false, correctionTries: 0, clipIds: [] };
}

/** Bewertung eines Versuchs; ein genutzter Hinweis verhindert 'good'. */
export function gradeFor(phrase: Phrase, attemptNo: 0 | 1, usedHint: boolean): 'good' | 'work' {
  const grade = phrase.attempts?.[attemptNo].grade ?? 'good';
  return usedHint && grade === 'good' ? 'work' : grade;
}

const RECORDING_STEPS: StepId[] = ['speak', 'correction', 'final'];

export function reduce(s: ItemState, e: ItemEvent, ctx: { phrase: Phrase; forceUnrecognized: boolean }): ItemState {
  if (e.type === 'restart') return initItem({ phraseId: s.phraseId, kind: s.kind });

  if (e.type === 'hint') {
    return s.kind === 'review' && s.step === 'speak' ? { ...s, usedHint: true } : s;
  }

  if (e.type === 'next') {
    switch (s.step) {
      case 'context':
        return { ...s, step: s.kind === 'new' ? 'listen' : 'speak' };
      case 'listen':
        return { ...s, step: 'speak' };
      case 'reveal':
        return { ...s, step: 'analysis' };
      case 'analysis':
        return { ...s, step: s.firstGrade === 'good' ? 'final' : 'correction' };
      case 'correction':
        return { ...s, step: 'final' };
      default:
        return s; // speak, final und next: weiter nur mit Aufnahme bzw. durch den Aufrufer
    }
  }

  // recorded
  if (!RECORDING_STEPS.includes(s.step)) return s;
  if (e.silent || ctx.forceUnrecognized) return { ...s, lastGrade: 'unrecognized' };
  const clipIds = e.clipId ? [...s.clipIds, e.clipId] : s.clipIds;

  switch (s.step) {
    case 'speak': {
      const g = gradeFor(ctx.phrase, 0, s.usedHint);
      return { ...s, clipIds, firstGrade: g, lastGrade: g, step: s.kind === 'new' ? 'analysis' : 'reveal' };
    }
    case 'correction': {
      if (s.correctionTries >= CORRECTION_TRIES) return s;
      const tries = s.correctionTries + 1;
      return { ...s, clipIds, correctionTries: tries, lastGrade: tries === 1 ? 'work' : 'good' };
    }
    default: {
      const g = gradeFor(ctx.phrase, 1, false);
      return { ...s, clipIds, finalGrade: g, lastGrade: g, step: 'next' };
    }
  }
}

export function stepIndex(s: ItemState): number {
  return (s.kind === 'new' ? STEPS_NEW : STEPS_REVIEW).indexOf(s.step);
}

export function revealFor(s: ItemState): { hanzi: boolean; pinyin: boolean; ru: boolean } {
  const i = stepIndex(s);
  const steps = s.kind === 'new' ? STEPS_NEW : STEPS_REVIEW;
  if (s.kind === 'new') {
    const late = i >= steps.indexOf('analysis');
    return { hanzi: true, pinyin: late, ru: late };
  }
  const late = i >= steps.indexOf('reveal');
  return { hanzi: late, pinyin: late, ru: true };
}
