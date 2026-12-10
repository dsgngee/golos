import type { Grade } from '../data/types';
import { t } from '../content/ru';
import styles from './GradeChip.module.css';

/** Bewertung in drei Stufen als umrandete Pille mit Text. */
export function GradeChip({ grade }: { grade: Grade }) {
  return <span className={`${styles.chip} ${grade === 'unrecognized' ? styles.muted : ''}`}>{t.grade[grade]}</span>;
}
