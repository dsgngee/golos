import { APARTMENT_PHRASES, BANK_PHRASES, courses } from './courses';
import { phraseById } from './phrases';
import type { Scenario } from './types';

/** Course phrases only: material and sample phrases never appear in curated scenarios. */
const coursePhraseIds = courses.move.lessons.flatMap((l) => l.phraseIds);
const byHsk = (level: 1 | 2) => coursePhraseIds.filter((id) => phraseById(id).hsk === level);

export const scenarios: Scenario[] = [
  {
    id: 'bank',
    title: 'В банке',
    description: 'Открыть счёт, оформить карту и обменять деньги.',
    phraseIds: BANK_PHRASES,
    dialogId: 'bank',
  },
  {
    id: 'apartment',
    title: 'Аренда квартиры',
    description: 'Спросить о цене и условиях, договориться о просмотре и въезде.',
    phraseIds: APARTMENT_PHRASES,
  },
  {
    id: 'doctor',
    title: 'У врача',
    description: 'Объяснить, что болит, и понять, что советует врач.',
    phraseIds: [],
  },
  {
    id: 'interview',
    title: 'Собеседование',
    description: 'Рассказать о себе, своём опыте и ожиданиях от работы.',
    phraseIds: [],
  },
  {
    id: 'hsk1',
    title: 'HSK 1',
    level: 1,
    description: 'Простые фразы уровня HSK 1: знакомство, вопросы в городе, такси.',
    phraseIds: byHsk(1),
  },
  {
    id: 'hsk2',
    title: 'HSK 2',
    level: 2,
    description: 'Фразы уровня HSK 2: просьбы, такси, банк и аренда жилья.',
    phraseIds: byHsk(2),
  },
  {
    id: 'hsk3',
    title: 'HSK 3',
    level: 3,
    description: 'Фразы посложнее для уверенного разговора.',
    phraseIds: [],
  },
];
