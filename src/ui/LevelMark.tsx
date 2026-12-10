import type { Level } from '../data/types';
import { t } from '../content/ru';
import styles from './LevelMark.module.css';

/** Drei Stufen: voller Punkt, halber Punkt, Ring. Form trägt die Information, nicht die Farbe. */
export function LevelMark({ level, withLabel }: { level: Level; withLabel?: boolean }) {
  const label = t.level[level];
  return (
    <span className={styles.mark} role="img" aria-label={label}>
      <svg className={`${styles.dot} ${level === 'hard' ? styles.hard : ''}`} viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
        {level === 'ok' && <circle cx="8" cy="8" r="6" className={styles.full} />}
        {level === 'mid' && (
          <>
            <circle cx="8" cy="8" r="5.25" className={styles.outline} />
            <path d="M8 2.75a5.25 5.25 0 0 0 0 10.5z" className={styles.full} />
          </>
        )}
        {level === 'hard' && <circle cx="8" cy="8" r="5.25" className={styles.ring} />}
      </svg>
      {withLabel && <span className={styles.text} aria-hidden="true">{label}</span>}
    </span>
  );
}
