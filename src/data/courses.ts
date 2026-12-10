import type { Course, GoalId, Lesson } from './types';

/**
 * Lessons 1–5 have phrases (1–3 are learned in the prepared state, 4 is today's lesson).
 * All four courses share these phrases; lessons 6–12 are titles only.
 */
const L1 = ['greet-hello', 'greet-from', 'greet-new', 'greet-chinese'];
const L2 = ['ask-slow', 'ask-again', 'ask-sorry', 'ask-toilet'];
const L3 = ['taxi-address', 'taxi-airport', 'taxi-stop', 'taxi-wechat'];
export const BANK_PHRASES = ['bank-card', 'bank-account', 'bank-passport', 'bank-phone', 'bank-exchange', 'bank-when'];
export const APARTMENT_PHRASES = ['flat-rent', 'flat-price', 'flat-metro', 'flat-see', 'flat-deposit', 'flat-when'];

const CONTENT = [L1, L2, L3, BANK_PHRASES, APARTMENT_PHRASES];

function lessons(titles: string[]): Lesson[] {
  return titles.map((title, i) => ({ title, phraseIds: [...(CONTENT[i] ?? [])] }));
}

export const courses: Record<GoalId, Course> = {
  move: {
    id: 'move',
    title: 'Переезд в Китай',
    lessons: lessons([
      'Знакомство',
      'Просьбы и вопросы',
      'Такси',
      'В банке',
      'Аренда квартиры',
      'Телефон и интернет',
      'В магазине',
      'В ресторане',
      'У врача',
      'Документы и виза',
      'Соседи и дом',
      'Первый рабочий день',
    ]),
  },
  hsk: {
    id: 'hsk',
    title: 'Подготовка к HSK',
    lessons: lessons([
      'Приветствие и знакомство',
      'Вопросы и просьбы',
      'Транспорт',
      'Деньги и банк',
      'Дом и жильё',
      'Время и даты',
      'Семья',
      'Еда и напитки',
      'Погода',
      'Покупки',
      'Хобби и свободное время',
      'Повторение перед экзаменом',
    ]),
  },
  work: {
    id: 'work',
    title: 'Китайский для работы',
    lessons: lessons([
      'Знакомство с коллегами',
      'Просьбы и уточнения',
      'Дорога в офис',
      'Банк и зарплатная карта',
      'Жильё рядом с офисом',
      'Встречи и расписание',
      'Телефонный звонок',
      'Обед с коллегами',
      'Командировка',
      'Переговоры',
      'Презентация проекта',
      'Собеседование',
    ]),
  },
  daily: {
    id: 'daily',
    title: 'Повседневные диалоги',
    lessons: lessons([
      'Знакомство',
      'Вежливые просьбы',
      'В такси',
      'В банке',
      'Поиск квартиры',
      'В кафе',
      'На рынке',
      'Доставка еды',
      'В аптеке',
      'В спортзале',
      'В гостях',
      'Выходные и праздники',
    ]),
  },
};
