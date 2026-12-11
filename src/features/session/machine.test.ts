import { describe, it, expect } from 'vitest';
import { phrases } from '../../data/phrases';
import type { Phrase } from '../../data/types';
import {
  CORRECTION_TRIES,
  STEPS_NEW,
  STEPS_REVIEW,
  initItem,
  canGoTo,
  reduce,
  revealFor,
  stepIndex,
  type ItemEvent,
  type ItemState,
} from './machine';
import type { ItemKind } from './schedule';

const bank = phrases.find((p) => p.id === 'bank-card')!;
const ok = (phrase: Phrase) => ({ phrase, forceUnrecognized: false });
const rec = (clipId?: string): ItemEvent => ({ type: 'recorded', silent: false, clipId });
const next: ItemEvent = { type: 'next' };

function run(s: ItemState, events: ItemEvent[], phrase: Phrase = bank): ItemState {
  return events.reduce((acc, e) => reduce(acc, e, ok(phrase)), s);
}

function withGrades(g0: 'good' | 'work', g1: 'good' | 'work'): Phrase {
  const a = bank.attempts![0];
  return { ...bank, attempts: [{ ...a, grade: g0 }, { ...a, grade: g1 }] };
}

describe('Zustandsmaschine der Sitzung', () => {
  it('neue Phrase bank-card, Glückspfad', () => {
    let s = initItem({ phraseId: 'bank-card', kind: 'new' });
    expect(s.step).toBe('context');
    s = run(s, [next]);
    expect(s.step).toBe('listen');
    s = run(s, [next]);
    expect(s.step).toBe('speak');
    s = run(s, [rec('c1')]);
    expect(s.step).toBe('analysis');
    expect(s.firstGrade).toBe('work');
    s = run(s, [next]);
    expect(s.step).toBe('correction');
    s = run(s, [rec('c2'), rec('c3')]);
    expect(s.lastGrade).toBe('good');
    expect(s.correctionTries).toBe(2);
    s = run(s, [next]);
    expect(s.step).toBe('final');
    s = run(s, [rec('c4')]);
    expect(s.step).toBe('next');
    expect(s.finalGrade).toBe('good');
    expect(s.clipIds).toEqual(['c1', 'c2', 'c3', 'c4']);
  });

  it('erster Versuch good springt von analysis direkt zu final', () => {
    const p = withGrades('good', 'good');
    const s = run(initItem({ phraseId: p.id, kind: 'new' }), [next, next, rec(), next], p);
    expect(s.firstGrade).toBe('good');
    expect(s.step).toBe('final');
  });

  it('silent in speak: Schritt bleibt, unrecognized, kein Clip', () => {
    let s = run(initItem({ phraseId: 'bank-card', kind: 'new' }), [next, next]);
    s = reduce(s, { type: 'recorded', silent: true, clipId: 'x' }, ok(bank));
    expect(s.step).toBe('speak');
    expect(s.lastGrade).toBe('unrecognized');
    expect(s.clipIds).toEqual([]);
  });

  it('forceUnrecognized: Schritt bleibt, unrecognized', () => {
    let s = run(initItem({ phraseId: 'bank-card', kind: 'new' }), [next, next]);
    s = reduce(s, rec('x'), { phrase: bank, forceUnrecognized: true });
    expect(s.step).toBe('speak');
    expect(s.lastGrade).toBe('unrecognized');
    expect(s.firstGrade).toBeUndefined();
  });

  it('Wiederholung mit Hinweis: firstGrade nie good', () => {
    const p = withGrades('good', 'good');
    let s = run(initItem({ phraseId: p.id, kind: 'review' }), [next], p);
    expect(s.step).toBe('speak');
    s = run(s, [{ type: 'hint' }, rec()], p);
    expect(s.usedHint).toBe(true);
    expect(s.firstGrade).toBe('work');
    expect(s.step).toBe('reveal');
  });

  it('revealFor', () => {
    const n = run(initItem({ phraseId: 'bank-card', kind: 'new' }), [next, next]);
    expect(revealFor(n)).toEqual({ hanzi: true, pinyin: false, ru: false });
    const r = run(initItem({ phraseId: 'bank-card', kind: 'review' }), [next]);
    expect(revealFor(r)).toEqual({ hanzi: false, pinyin: false, ru: true });
    const ra = run(r, [rec(), next]);
    expect(ra.step).toBe('analysis');
    expect(revealFor(ra)).toEqual({ hanzi: true, pinyin: true, ru: true });
  });

  it('Prinzip 1: kein Pinyin vor dem ersten eigenen Versuch', () => {
    for (const p of phrases) {
      for (const kind of ['new', 'review'] as ItemKind[]) {
        let s = initItem({ phraseId: p.id, kind });
        for (let i = 0; i < 10 && s.step !== 'speak'; i++) {
          expect(s.firstGrade).toBeUndefined();
          expect(revealFor(s).pinyin).toBe(false);
          s = reduce(s, next, ok(p));
        }
        expect(s.step).toBe('speak');
        expect(s.firstGrade).toBeUndefined();
        expect(revealFor(s).pinyin).toBe(false);
      }
    }
  });

  it('attempts[1] work gibt finalGrade work', () => {
    const p = withGrades('work', 'work');
    const s = run(initItem({ phraseId: p.id, kind: 'new' }), [next, next, rec(), next, rec(), next, rec()], p);
    expect(s.step).toBe('next');
    expect(s.finalGrade).toBe('work');
  });

  it('stepIndex bei final ist 5 für beide Arten', () => {
    for (const kind of ['new', 'review'] as ItemKind[]) {
      const s = { ...initItem({ phraseId: 'bank-card', kind }), step: 'final' as const };
      expect(stepIndex(s)).toBe(5);
    }
    expect(STEPS_NEW).toHaveLength(7);
    expect(STEPS_REVIEW).toHaveLength(7);
  });

  it('ignorierte Ereignisse liefern dasselbe Objekt', () => {
    const c = initItem({ phraseId: 'bank-card', kind: 'new' });
    expect(reduce(c, rec(), ok(bank))).toBe(c);
    expect(reduce(c, { type: 'hint' }, ok(bank))).toBe(c);
    const sp = run(c, [next, next]);
    expect(reduce(sp, next, ok(bank))).toBe(sp);
    expect(reduce(sp, { type: 'hint' }, ok(bank))).toBe(sp);
    const fin = { ...sp, step: 'final' as const };
    expect(reduce(fin, next, ok(bank))).toBe(fin);
    const last = { ...sp, step: 'next' as const };
    expect(reduce(last, next, ok(bank))).toBe(last);
  });

  it('Korrekturversuche sind auf 3 begrenzt', () => {
    let s: ItemState = { ...initItem({ phraseId: 'bank-card', kind: 'new' }), step: 'correction' };
    s = run(s, [rec('a'), rec('b'), rec('c')]);
    expect(s.correctionTries).toBe(CORRECTION_TRIES);
    const capped = reduce(s, rec('d'), ok(bank));
    expect(capped).toBe(s);
    expect(s.clipIds).toEqual(['a', 'b', 'c']);
    expect(reduce(s, next, ok(bank)).step).toBe('final');
  });

  it('restart setzt auf Schritt 1 zurück', () => {
    const s = run(initItem({ phraseId: 'bank-card', kind: 'new' }), [next, next, rec('a')]);
    const r = reduce(s, { type: 'restart' }, ok(bank));
    expect(r).toEqual(initItem({ phraseId: 'bank-card', kind: 'new' }));
  });
  describe('Zurück zu einem erledigten Schritt (goto)', () => {
    const go = (step: ItemState['step']): ItemEvent => ({ type: 'goto', step });

    it('geht nur zurück, nie auf den aktuellen oder einen späteren Schritt', () => {
      const s = run(initItem({ phraseId: 'bank-card', kind: 'new' }), [next, next]);
      expect(s.step).toBe('speak');
      expect(canGoTo(s, 'context')).toBe(true);
      expect(canGoTo(s, 'listen')).toBe(true);
      expect(canGoTo(s, 'speak')).toBe(false);
      expect(canGoTo(s, 'analysis')).toBe(false);
      expect(reduce(s, go('speak'), ok(bank))).toBe(s);
      expect(reduce(s, go('final'), ok(bank))).toBe(s);
      expect(reduce(s, go('listen'), ok(bank)).step).toBe('listen');
    });

    it('übersprungene Korrektur ist kein Ziel', () => {
      const p = withGrades('good', 'good');
      const s = run(initItem({ phraseId: p.id, kind: 'new' }), [next, next, rec(), next], p);
      expect(s.step).toBe('final');
      expect(canGoTo(s, 'correction')).toBe(false);
      expect(reduce(s, go('correction'), ok(p))).toBe(s);
      expect(canGoTo(s, 'analysis')).toBe(true);
    });

    it('zurück vor die Aufnahme löscht Bewertungen und Korrekturen, Aufnahmen bleiben', () => {
      const s = run(initItem({ phraseId: 'bank-card', kind: 'new' }), [next, next, rec('c1'), next, rec('c2'), next, rec('c3')]);
      expect(s.step).toBe('next');
      const r = reduce(s, go('listen'), ok(bank));
      expect(r.step).toBe('listen');
      expect(r.firstGrade).toBeUndefined();
      expect(r.lastGrade).toBeUndefined();
      expect(r.finalGrade).toBeUndefined();
      expect(r.correctionTries).toBe(0);
      expect(r.clipIds).toEqual(['c1', 'c2', 'c3']);
      expect(revealFor(r)).toEqual({ hanzi: true, pinyin: false, ru: false });
    });

    it('zurück zur Korrektur gibt die Versuche frei und behält die erste Bewertung', () => {
      let s: ItemState = { ...initItem({ phraseId: 'bank-card', kind: 'new' }), step: 'analysis', firstGrade: 'work', lastGrade: 'work' };
      s = run(s, [next, rec(), rec(), rec(), next, rec()]);
      expect(s.step).toBe('next');
      const r = reduce(s, go('correction'), ok(bank));
      expect(r.step).toBe('correction');
      expect(r.correctionTries).toBe(0);
      expect(r.firstGrade).toBe('work');
      expect(r.lastGrade).toBe('work');
      expect(r.finalGrade).toBeUndefined();
    });

    it('Wiederholung: wer die Antwort gesehen hat und zurückgeht, gilt als mit Hinweis', () => {
      const s = run(initItem({ phraseId: 'bank-card', kind: 'review' }), [next, rec(), next]);
      expect(s.step).toBe('analysis');
      expect(s.usedHint).toBe(false);
      const r = reduce(s, go('speak'), ok(bank));
      expect(r.step).toBe('speak');
      expect(r.usedHint).toBe(true);
      const fresh = run(initItem({ phraseId: 'bank-card', kind: 'review' }), [next]);
      expect(reduce(fresh, go('context'), ok(bank)).usedHint).toBe(false);
    });
  });
});
