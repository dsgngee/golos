import { phraseById } from './phrases';
import type { DiarySeed, HskLevel, Level, Line, Spot } from './types';

const lineOf = (id: string): Line => {
  const { hanzi, syllables, ru } = phraseById(id);
  return { hanzi, syllables, ru };
};

export const toneLevels: Record<1 | 2 | 3 | 4, Level> = { 1: 'ok', 2: 'hard', 3: 'mid', 4: 'ok' };

/** Sounds that are typically hard for Russian speakers (reference: v2/fortschritt-karte.html). */
export const soundGrid: { sound: string; level: Level }[] = [
  { sound: 'zh', level: 'mid' },
  { sound: 'ch', level: 'ok' },
  { sound: 'sh', level: 'ok' },
  { sound: 'r', level: 'hard' },
  { sound: 'j', level: 'ok' },
  { sound: 'q', level: 'hard' },
  { sound: 'x', level: 'mid' },
  { sound: 'ü', level: 'mid' },
  { sound: 'z', level: 'ok' },
  { sound: 'c', level: 'mid' },
  { sound: 'e', level: 'mid' },
  { sound: '-ng', level: 'ok' },
];

/** The same hard spots as in the prepared analyses of the phrases. */
export const spots: Spot[] = [
  {
    id: 'tone2',
    kind: 'tone',
    label: '2-й тон',
    tone: 2,
    level: 'hard',
    example: lineOf('bank-card'),
    highlight: 6,
    attempts: 14,
    phraseIds: ['bank-card', 'bank-phone', 'bank-exchange', 'taxi-airport', 'flat-price', 'greet-from'],
    pair: ['háng', 'hàng'],
    pairHanzi: ['航', '沆'],
    explanation: '2-й тон поднимается от середины вверх, как в переспросе «да?». В конце слога голос не должен падать.',
  },
  {
    id: 'sound-r',
    kind: 'sound',
    label: 'Звук r',
    sound: 'r',
    level: 'hard',
    example: lineOf('flat-when'),
    highlight: 6,
    attempts: 9,
    phraseIds: ['flat-when', 'greet-hello'],
    pair: ['rù', 'shù'],
    pairHanzi: ['入', '树'],
    explanation:
      'r — звонкая пара к sh: кончик языка загнут назад и не вибрирует. Звучит ближе к «ж», чем к русскому «р».',
  },
  {
    id: 'sound-q',
    kind: 'sound',
    label: 'Звук q',
    sound: 'q',
    level: 'hard',
    example: lineOf('taxi-address'),
    highlight: 3,
    attempts: 7,
    phraseIds: ['taxi-address', 'ask-slow', 'bank-exchange', 'flat-price'],
    pair: ['qù', 'jù'],
    pairHanzi: ['去', '句'],
    explanation:
      'Кончик языка у нижних зубов, после q — сильный выдох. Без выдоха q превращается в j: вместо qù слышно jù.',
  },
  {
    id: 'tone3-sandhi',
    kind: 'tone',
    label: '3-й тон перед 3-м',
    tone: 3,
    level: 'mid',
    example: lineOf('greet-hello'),
    highlight: 0,
    attempts: 5,
    phraseIds: ['greet-hello', 'ask-toilet', 'taxi-wechat', 'flat-rent'],
    pair: ['ní hǎo', 'nǐ hǎo'],
    // Sandhi: 你好 wird von der TTS als ní hǎo gesprochen (Zielform, Index 0); die Fehlerseite nǐ hǎo ist nicht per Hanzi erzeugbar.
    pairHanzi: ['你好', null],
    explanation: 'Перед 3-м тоном 3-й звучит как 2-й: nǐ hǎo произносится как ní hǎo. На письме тон не меняется.',
  },
];

const rank: Record<Level, number> = { hard: 0, mid: 1, ok: 2 };

/**
 * Die schwierigen Stellen, einzige Quelle für alle Zählungen («Сегодня», Karte B, Karte C): alle Stellen, die noch Arbeit
 * brauchen (nicht 'ok'), hard vor mid, bei Gleichstand mehr Versuche zuerst.
 */
export function hardSpots(): Spot[] {
  return spots.filter((s) => s.level !== 'ok').sort((a, b) => rank[a.level] - rank[b.level] || b.attempts - a.attempts);
}

export const readinessByLevel: Record<HskLevel, number> = { 1: 85, 2: 60, 3: 30 };

/** Prepared diary entries (no audio) over the last 5 days. */
export const diarySeed: DiarySeed[] = [
  { phraseId: 'greet-hello', daysAgoFirst: 5, daysAgoLast: 2 },
  { phraseId: 'ask-slow', daysAgoFirst: 4, daysAgoLast: 1 },
  { phraseId: 'taxi-address', daysAgoFirst: 3, daysAgoLast: 1 },
  { phraseId: 'taxi-airport', daysAgoFirst: 2, daysAgoLast: 1 },
  { phraseId: 'bank-card', daysAgoFirst: 1, daysAgoLast: 1 },
];
