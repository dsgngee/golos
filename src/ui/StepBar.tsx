import { t } from '../content/ru';
import styles from './StepBar.module.css';

/** Segmentierter Schrittfortschritt: erledigt ink, aktuell Akzent, offen line. `index` ist 0-basiert. */
export function StepBar({ index, total = 7 }: { index: number; total?: number }) {
  return (
    <div className={styles.bar} role="img" aria-label={t.session.stepOf(index + 1, total)}>
      {Array.from({ length: total }, (_, i) => (
        <i key={i} className={i < index ? styles.done : i === index ? styles.current : styles.open} />
      ))}
    </div>
  );
}
