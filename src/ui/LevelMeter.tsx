import styles from './LevelMeter.module.css';

const HEIGHTS = [6, 10, 16, 12, 22, 18, 28, 20, 34, 24, 30, 38, 26, 32, 22, 36, 28, 18, 30, 20, 14, 22, 12, 8];
const REST = 4;
const MIN = 4;

/** Zeigt den Aufnahmepegel (0..1). `null` = Ruhe. */
export function LevelMeter({ level }: { level: number | null }) {
  const active = level !== null;
  const l = active ? Math.min(1, Math.max(0, level)) : 0;
  return (
    <div className={`${styles.meter} ${active ? styles.active : ''}`} aria-hidden="true">
      {HEIGHTS.map((h, i) => (
        <i key={i} style={{ height: active ? Math.max(MIN, Math.round(h * l)) : REST }} />
      ))}
    </div>
  );
}
