import type { Grade } from '../data/types';
import { t } from '../content/ru';
import styles from './GradeResult.module.css';

/**
 * Bewertung als Ergebnis, nicht als Steuerelement: Punkt und Text, ohne Rahmen. Voller Punkt = gut, Ring in Akzent =
 * üben, grauer Ring = nicht erkannt. Für tippbare Bewertungen (Dialog) bleibt `GradeChip`.
 */
export function GradeResult({ grade }: { grade: Grade }) {
  return (
    <p className={styles.result}>
      <span className={`${styles.dot} ${styles[grade]}`} aria-hidden="true" />
      {t.grade[grade]}
    </p>
  );
}
