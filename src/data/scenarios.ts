import { APARTMENT_PHRASES, BANK_PHRASES } from './courses';
import { phrases } from './phrases';
import type { Scenario } from './types';

const byHsk = (level: 1 | 2) => phrases.filter((p) => p.hsk === level).map((p) => p.id);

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
    description: 'Простые фразы из словаря HSK 1: знакомство, вопросы, время.',
    phraseIds: byHsk(1),
  },
  {
    id: 'hsk2',
    title: 'HSK 2',
    description: 'Фразы из словаря HSK 2: просьбы, дорога, покупки.',
    phraseIds: byHsk(2),
  },
  {
    id: 'hsk3',
    title: 'HSK 3',
    description: 'Фразы посложнее для уверенного разговора.',
    phraseIds: [],
  },
];
