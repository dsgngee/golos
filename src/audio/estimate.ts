import { hanziCount } from '../i18n/pinyin';

/** Geschätzte Sprechdauer in ms, auch für die stumme Wiedergabe. Rein rechnerisch, ohne Audio. */
export function estimateMs(text: string): number {
  return 400 + 300 * hanziCount(text);
}
