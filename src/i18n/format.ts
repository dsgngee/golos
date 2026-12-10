export type PluralForms = readonly [one: string, few: string, many: string];

export const FORMS: Record<'phrase' | 'repetition' | 'attempt' | 'day' | 'spot', PluralForms> = {
  phrase: ['фраза', 'фразы', 'фраз'],
  repetition: ['повторение', 'повторения', 'повторений'],
  attempt: ['попытка', 'попытки', 'попыток'],
  day: ['день', 'дня', 'дней'],
  spot: ['трудное место', 'трудных места', 'трудных мест'],
};

export function plural(n: number, forms: PluralForms): string {
  const abs = Math.abs(Math.trunc(n));
  const mod100 = abs % 100;
  const mod10 = abs % 10;
  if (mod100 >= 11 && mod100 <= 14) return forms[2];
  if (mod10 === 1) return forms[0];
  if (mod10 >= 2 && mod10 <= 4) return forms[1];
  return forms[2];
}

export function countLabel(n: number, forms: PluralForms): string {
  return `${n} ${plural(n, forms)}`;
}

const pad = (n: number) => String(n).padStart(2, '0');

export function formatClock(sec: number): string {
  const total = Math.max(0, Math.floor(sec));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

export function formatRemaining(sec: number): string {
  return `−${formatClock(sec)}`;
}

export function formatDurationHuman(sec: number): string {
  const minutes = Math.max(1, Math.floor(sec / 60));
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} мин`;
  return m === 0 ? `${h} ч` : `${h} ч ${m} мин`;
}

export function formatEstimate(sec: number): string {
  return `≈ ${formatDurationHuman(sec)}`;
}

export function formatRate(rate: number): string {
  return `${String(rate).replace('.', ',')}×`;
}

const dayFormat = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' });

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

export function formatDay(date: Date, now: Date): string {
  const diffDays = Math.round((startOfDay(now) - startOfDay(date)) / 86_400_000);
  if (diffDays === 0) return 'сегодня';
  if (diffDays === 1) return 'вчера';
  return dayFormat.format(date);
}

/** Tag als Überschrift (heute, gestern oder Datum, groß geschrieben); `day` ist ein ISO-Tag der Prototyp-Uhr, lokal gelesen. */
export function formatDayLabel(day: string, now: Date): string {
  const [y, m, d] = day.split('-').map(Number);
  const text = formatDay(new Date(y, m - 1, d), now);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** «с сегодняшнего дня», «со вчерашнего дня» oder «с 8 декабря»: Beginn einer Reihe ab einem ISO-Tag der Prototyp-Uhr. */
export function formatSince(day: string, now: Date): string {
  const [y, m, d] = day.split('-').map(Number);
  const text = formatDay(new Date(y, m - 1, d), now);
  if (text === 'сегодня') return 'с сегодняшнего дня';
  if (text === 'вчера') return 'со вчерашнего дня';
  return `с ${text}`;
}

const DUE_NAMED: Record<number, string> = {
  0: 'сегодня',
  1: 'завтра',
  7: 'через неделю',
  14: 'через 2 недели',
  30: 'через месяц',
  90: 'через 3 месяца',
};

/** Distance to the next review in days, e.g. «через 3 дня». */
export function formatDue(days: number): string {
  const n = Math.max(0, Math.round(days));
  return DUE_NAMED[n] ?? `через ${n} ${plural(n, FORMS.day)}`;
}

const WEEKDAYS = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'] as const;
const MONTHS_SHORT = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'] as const;

/** «чт, 10 дек» — lowercase, no dots. */
export function formatWeekdayDate(d: Date): string {
  return `${WEEKDAYS[d.getDay()]}, ${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;
}

export function normalizeSearch(s: string): string {
  return s.toLowerCase().replace(/ё/g, 'е').trim().replace(/\s+/g, ' ');
}
