import { hanziCount, isCjk, toneOf } from '../i18n/pinyin';
import { courses } from './courses';
import { dialogs } from './dialogs';
import { samplePhrasesRu, samplePhrasesZh, sampleTextRu, sampleTextZh, seedMaterials } from './materials';
import { onboardingReadText } from './onboarding';
import { BANK_PHRASE_ID, phraseById, phrases } from './phrases';
import { diarySeed, readinessByLevel, soundGrid, spots, toneLevels } from './progress';
import { scenarios } from './scenarios';
import type { Line, Phrase, Syllable, Tone } from './types';

const dialogLines: [string, Line][] = dialogs.flatMap((d) =>
  d.turns.flatMap((t, i): [string, Line][] => [
    [`${d.id}#${i + 1} partner`, t.partner],
    [`${d.id}#${i + 1} user`, t.user],
  ]),
);
const allLines: [string, Line][] = [
  ...phrases.map((p): [string, Line] => [p.id, p]),
  ...dialogLines,
  ...spots.map((s): [string, Line] => [`spot ${s.id}`, s.example]),
];

/** Model tones as the clone speaks them (sandhi applied). */
const modelTones = (syl: Syllable[]): Tone[] => syl.map((s) => s.spoken ?? s.tone);

/** For each syllable: is it followed by punctuation (a pause) before the next syllable? */
function pauseAfter(line: Line): boolean[] {
  const chars = Array.from(line.hanzi);
  const out: boolean[] = [];
  let idx = -1;
  for (const ch of chars) {
    if (isCjk(ch)) {
      idx += 1;
      out[idx] = false;
    } else if (idx >= 0) {
      out[idx] = true;
    }
  }
  return out;
}

describe.each(allLines)('%s', (_name, line) => {
  test('one syllable per hanzi', () => {
    expect(line.syllables.length).toBe(hanziCount(line.hanzi));
  });

  test('syllables are lowercase, without spaces or punctuation', () => {
    for (const s of line.syllables) {
      expect(s.py).toBe(s.py.toLowerCase());
      expect(s.py).toMatch(/^[\p{L}\p{M}]+$/u);
    }
  });

  test('tone matches the tone mark', () => {
    for (const s of line.syllables) expect([s.py, toneOf(s.py)]).toEqual([s.py, s.tone]);
  });

  test('spoken only on 3rd tone and only as 2', () => {
    for (const s of line.syllables) {
      if (s.spoken !== undefined) {
        expect(s.tone).toBe(3);
        expect(s.spoken).toBe(2);
      }
    }
  });

  test('3-3 sandhi: first of two 3rd tones (no pause between) is spoken 2', () => {
    const pause = pauseAfter(line);
    line.syllables.forEach((s, i) => {
      const next = line.syllables[i + 1];
      const sandhi = s.tone === 3 && next?.tone === 3 && !pause[i];
      expect([s.py, i, s.spoken === 2]).toEqual([s.py, i, sandhi]);
    });
  });

  test('一 and 不 follow the marked tone change convention', () => {
    const chars = Array.from(line.hanzi).filter(isCjk);
    const pause = pauseAfter(line);
    chars.forEach((ch, i) => {
      const s = line.syllables[i];
      const next = pause[i] ? undefined : line.syllables[i + 1];
      if (ch === '不' && s.tone !== 5) expect(s.py).toBe(next?.tone === 4 ? 'bú' : 'bù');
      if (ch === '一') {
        const expected = !next ? 'yī' : next.tone === 4 ? 'yí' : 'yì';
        expect(s.py).toBe(expected);
      }
    });
  });
});

describe('phrases', () => {
  test('ids are unique', () => {
    expect(new Set(phrases.map((p) => p.id)).size).toBe(phrases.length);
  });

  test('every phrase has Russian text and a situation', () => {
    for (const p of phrases) {
      expect(p.ru).toMatch(/[А-Яа-яЁё]/);
      expect(p.situation).toMatch(/[А-Яа-яЁё]/);
    }
  });

  const withAttempts = phrases.filter((p): p is Phrase & { attempts: NonNullable<Phrase['attempts']> } => !!p.attempts);

  test.each(withAttempts.map((p) => [p.id, p] as const))('%s: attempts are consistent', (_id, p) => {
    const model = modelTones(p.syllables);
    p.attempts.forEach((a, n) => {
      if (a.userTones) expect(a.userTones.length).toBe(p.syllables.length);
      if (a.grade === 'work') expect(a.focus).toBeDefined();
      if (a.grade === 'good') expect(a.focus).toBeUndefined();
      if (a.focus) {
        expect(a.focus.syllable).toBeLessThan(p.syllables.length);
        expect(a.focus.text.startsWith(`${p.syllables[a.focus.syllable].py} — `)).toBe(true);
      }
      if (n === 0) expect(a.userTones).toBeDefined();
      if (a.userTones) {
        const diff = a.userTones.flatMap((t, i) => (t === model[i] ? [] : [i]));
        if (a.focus?.kind === 'tone') expect(diff).toEqual([a.focus.syllable]);
        else expect(diff).toEqual([]);
      }
    });
  });

  test('every minimal pair carries hanzi per side (null or a non-empty Han string), at least one playable', () => {
    const focuses = withAttempts.flatMap((p) => p.attempts.flatMap((a) => (a.focus?.pair ? [[p.id, a.focus] as const] : [])));
    expect(focuses.length).toBeGreaterThan(0);
    for (const [id, f] of focuses) {
      expect(f.pairHanzi, id).toBeDefined();
      expect(f.pairHanzi!.length, id).toBe(2);
      for (const h of f.pairHanzi!) {
        if (h === null) continue;
        expect(h.length, id).toBeGreaterThan(0);
        expect([...h].every(isCjk), id).toBe(true);
      }
      expect(f.pairHanzi!.some((h) => h !== null), id).toBe(true);
      // Einsilbige Paare: je Seite genau ein Zeichen, beide Seiten hörbar.
      if (!f.pair![0].includes(' ')) expect(f.pairHanzi!.map((h) => h?.length), id).toEqual([1, 1]);
    }
  });

  test('phraseById', () => {
    expect(phraseById('bank-card').attempts?.[0].focus?.syllable).toBe(6);
    expect(() => phraseById('nope')).toThrow();
  });

  test('bank-card matches the reference', () => {
    const p = phraseById(BANK_PHRASE_ID);
    expect(BANK_PHRASE_ID).toBe('bank-card');
    expect(p.hanzi).toBe('我想办一张银行卡');
    expect(p.syllables.map((s) => s.py).join(' ')).toBe('wǒ xiǎng bàn yì zhāng yín háng kǎ');
    expect(p.ru).toBe('Я хочу оформить банковскую карту.');
    expect(p.situation).toBe('В банке · оформить карту');
    expect(p.scene).toBe('Вы хотите оформить банковскую карту.');
    expect(p.attempts?.[0]).toMatchObject({
      grade: 'work',
      focus: { syllable: 6, kind: 'tone', text: 'háng — тон должен идти вверх, а у вас он падает', pair: ['háng', 'hàng'] },
    });
    expect(p.attempts?.[1].grade).toBe('good');
  });

  test('at least two phrases stay at «work» in the final attempt', () => {
    expect(phrases.filter((p) => p.attempts?.[1].grade === 'work').length).toBeGreaterThanOrEqual(2);
  });
});

describe('courses', () => {
  const ids = new Set(phrases.map((p) => p.id));

  test.each(Object.values(courses).map((c) => [c.id, c] as const))('%s', (id, c) => {
    expect(c.lessons).toHaveLength(12);
    for (const l of c.lessons) {
      expect(l.title).toMatch(/[А-Яа-яЁё]/);
      for (const pid of l.phraseIds) expect(ids).toContain(pid);
    }
    expect(c.lessons[3].phraseIds).toEqual(courses.move.lessons[3].phraseIds);
    expect(c.lessons[4].phraseIds).toEqual(courses.move.lessons[4].phraseIds);
    expect(id).toBe(c.id);
  });

  test('«Переезд в Китай»: 4·3 learned, then bank and apartment, rest titles only', () => {
    const move = courses.move;
    expect(move.title).toBe('Переезд в Китай');
    expect(move.lessons.map((l) => l.phraseIds.length)).toEqual([4, 4, 4, 6, 6, 0, 0, 0, 0, 0, 0, 0]);
    expect(move.lessons[3].title).toBe('В банке');
    expect(move.lessons[3].phraseIds).toContain('bank-card');
    expect(move.lessons[4].title).toBe('Аренда квартиры');
    const coursePhrases = move.lessons.flatMap((l) => l.phraseIds);
    expect(new Set(coursePhrases).size).toBe(24);
    for (const pid of coursePhrases) expect(phraseById(pid).attempts).toBeDefined();
  });
});

describe('scenarios', () => {
  test('order and content', () => {
    expect(scenarios.map((s) => s.id)).toEqual(['bank', 'apartment', 'doctor', 'interview', 'hsk1', 'hsk2', 'hsk3']);
    const byId = Object.fromEntries(scenarios.map((s) => [s.id, s]));
    expect(byId.bank.phraseIds).toEqual(courses.move.lessons[3].phraseIds);
    expect(byId.apartment.phraseIds).toEqual(courses.move.lessons[4].phraseIds);
    expect(byId.bank.dialogId).toBe('bank');
    for (const id of ['doctor', 'interview', 'hsk3']) expect(byId[id].phraseIds).toEqual([]);
    const coursePhrases = courses.move.lessons.flatMap((l) => l.phraseIds);
    expect(byId.hsk1.phraseIds).toEqual(coursePhrases.filter((id) => phraseById(id).hsk === 1));
    expect(byId.hsk2.phraseIds).toEqual(coursePhrases.filter((id) => phraseById(id).hsk === 2));
    for (const s of scenarios) for (const pid of s.phraseIds) expect(pid).not.toMatch(/^(num|zh|ru)-/);
    expect(byId.hsk1.phraseIds.length).toBeGreaterThan(0);
    for (const s of scenarios) for (const pid of s.phraseIds) phraseById(pid);
  });
});

describe('dialogs', () => {
  test('bank dialog', () => {
    expect(dialogs[0].id).toBe('bank');
    expect(dialogs[0].scenarioId).toBe('bank');
    expect(dialogs[0].turns.length).toBe(5);
    const t2 = dialogs[0].turns[1];
    expect(t2.partner.hanzi).toBe('好的，请出示您的护照。');
    expect(t2.user.cue).toBe('Вот, пожалуйста');
    const grades = dialogs[0].turns.map((t) => t.user.grade);
    expect(grades).toContain('work');
    expect(grades).toContain('good');
    for (const t of dialogs[0].turns) {
      if (t.user.grade === 'work') expect(t.user.focus).toBeDefined();
      if (t.user.focus) {
        expect(t.user.focus.syllable).toBeLessThan(t.user.syllables.length);
        expect(t.user.focus.text.startsWith(`${t.user.syllables[t.user.focus.syllable].py} — `)).toBe(true);
      }
    }
  });
});

describe('materials', () => {
  test('seed material and samples', () => {
    expect(seedMaterials.map((m) => m.id)).toEqual(['numbers']);
    expect(seedMaterials[0]).toMatchObject({ title: 'Конспект „Числа и деньги“', lang: 'zh' });
    expect(seedMaterials[0].phraseIds).toHaveLength(6);
    expect(samplePhrasesZh).toHaveLength(4);
    expect(samplePhrasesRu).toHaveLength(4);
    expect(hanziCount(sampleTextZh)).toBeGreaterThan(10);
    expect(sampleTextRu).toMatch(/[А-Яа-яЁё]/);
    for (const pid of [...seedMaterials[0].phraseIds, ...samplePhrasesZh, ...samplePhrasesRu]) {
      expect(phraseById(pid).attempts).toBeUndefined();
    }
  });
});

describe('progress', () => {
  test('tones, sounds, spots', () => {
    expect(toneLevels).toEqual({ 1: 'ok', 2: 'hard', 3: 'mid', 4: 'ok' });
    expect(soundGrid.map((s) => s.sound)).toEqual(['zh', 'ch', 'sh', 'r', 'j', 'q', 'x', 'ü', 'z', 'c', 'e', '-ng']);
    expect(spots.map((s) => [s.id, s.level])).toEqual([
      ['tone2', 'hard'],
      ['sound-r', 'hard'],
      ['sound-q', 'hard'],
      ['tone3-sandhi', 'mid'],
    ]);
    const tone2 = spots[0];
    expect(tone2.example.hanzi).toBe(phraseById('bank-card').hanzi);
    expect(tone2.highlight).toBe(6);
    for (const s of spots) {
      expect(s.highlight).toBeLessThan(s.example.syllables.length);
      expect(s.phraseIds.length).toBeGreaterThan(0);
      for (const pid of s.phraseIds) phraseById(pid);
    }
    expect(readinessByLevel).toEqual({ 1: 85, 2: 60, 3: 30 });
  });

  test('diary seed: 5 entries over the last 5 days, lessons 1–4, incl. bank-card', () => {
    const lessons14 = courses.move.lessons.slice(0, 4).flatMap((l) => l.phraseIds);
    expect(diarySeed).toHaveLength(5);
    expect(diarySeed.map((d) => d.phraseId)).toContain('bank-card');
    for (const d of diarySeed) {
      expect(lessons14).toContain(d.phraseId);
      expect(d.daysAgoFirst).toBeGreaterThanOrEqual(d.daysAgoLast);
      expect(d.daysAgoFirst).toBeLessThanOrEqual(5);
      expect(d.daysAgoLast).toBeGreaterThanOrEqual(0);
    }
  });

  test('onboarding text', () => {
    expect(onboardingReadText).toMatch(/[А-Яа-яЁё]/);
  });
});
