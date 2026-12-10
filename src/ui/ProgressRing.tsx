import { t } from '../content/ru';
import styles from './ProgressRing.module.css';

const R = 22;
const C = 2 * Math.PI * R;

/** Kreisfortschritt mit Mono-Text `done/total`. `tone` wählt die Farben für dunkle oder helle Flächen. */
export function ProgressRing({ done, total, tone }: { done: number; total: number; tone: 'onInverse' | 'onBg' }) {
  const frac = total > 0 ? Math.min(1, Math.max(0, done / total)) : 0;
  return (
    <span className={`${styles.ring} ${tone === 'onInverse' ? styles.onInverse : styles.onBg}`} role="img" aria-label={t.session.ringLabel(done, total)}>
      <svg viewBox="0 0 52 52" width="52" height="52" aria-hidden="true">
        <circle className={styles.track} cx="26" cy="26" r={R} />
        <circle
          className={styles.arc}
          cx="26"
          cy="26"
          r={R}
          strokeDasharray={`${C * frac} ${C}`}
          transform="rotate(-90 26 26)"
        />
      </svg>
      <span className={styles.text} aria-hidden="true">
        {done}/{total}
      </span>
    </span>
  );
}
