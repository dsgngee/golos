import { t } from '../content/ru';
import styles from './StepBar.module.css';

interface Props {
  /** Aktueller Schritt, 0-basiert. */
  index: number;
  total?: number;
  /** Ohne `onSelect` ist die Leiste reine Anzeige. Mit ihr werden erledigte Segmente zu Knöpfen. */
  onSelect?(i: number): void;
  /** Welches erledigte Segment antippbar ist (Standard: alle). */
  canSelect?(i: number): boolean;
  /** Name des Schritts für die Ansage des Knopfs. */
  stepName?(i: number): string;
}

/** Segmentierter Schrittfortschritt: erledigt ink, aktuell Akzent, offen line. */
export function StepBar({ index, total = 7, onSelect, canSelect = () => true, stepName }: Props) {
  const label = t.session.stepOf(index + 1, total);
  return (
    <div className={styles.bar} role={onSelect ? 'group' : 'img'} aria-label={label}>
      {Array.from({ length: total }, (_, i) => {
        const cls = i < index ? styles.done : i === index ? styles.current : styles.open;
        if (onSelect && i < index && canSelect(i)) {
          return (
            <button
              key={i}
              type="button"
              className={`${styles.seg} ${styles.tap} ${cls}`}
              aria-label={t.session.goToStep(i + 1, stepName?.(i) ?? '')}
              onClick={() => onSelect(i)}
            />
          );
        }
        return <i key={i} className={`${styles.seg} ${cls}`} aria-hidden={onSelect ? true : undefined} />;
      })}
    </div>
  );
}
