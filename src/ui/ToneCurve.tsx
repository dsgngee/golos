import type { Syllable, Tone } from '../data/types';
import { t } from '../content/ru';
import styles from './ToneCurve.module.css';

// Konturen je Ton als y-Werte (0 = hoch, 60 = tief), gleichmäßig über die Silbenbreite verteilt.
export const CONTOURS: Record<Tone, readonly number[]> = {
  1: [12, 12],
  2: [40, 18],
  3: [45, 55, 40],
  4: [10, 50],
  5: [35, 38],
};

const CELL = 64;
const PAD = 12;
const CURVE_H = 60;
const TOP = 6;
const H = TOP + CURVE_H + 6;

/** Pfad einer Kontur innerhalb der Silbe `i`. Drei Punkte werden als weiche Kurve gezeichnet. */
function pathFor(tone: Tone, i: number): string {
  const ys = CONTOURS[tone];
  const x0 = i * CELL + PAD;
  const x1 = (i + 1) * CELL - PAD;
  const pts = ys.map((y, k) => [x0 + ((x1 - x0) * k) / (ys.length - 1), TOP + y] as const);
  if (pts.length === 2) return `M${pts[0][0]} ${pts[0][1]}L${pts[1][0]} ${pts[1][1]}`;
  const [a, b, c] = pts;
  return `M${a[0]} ${a[1]}Q${(a[0] + b[0]) / 2} ${b[1]} ${b[0]} ${b[1]}T${c[0]} ${c[1]}`;
}

interface Props {
  syllables: Syllable[];
  userTones?: Tone[];
  highlight?: number;
  compact?: boolean;
}

/** Tonkurve: Vorbild gestrichelt (`spoken ?? tone`), eigener Versuch durchgezogen in Akzent. */
export function ToneCurve({ syllables, userTones, highlight, compact }: Props) {
  const hasHl = highlight !== undefined && highlight >= 0 && highlight < syllables.length;
  const from = compact && hasHl ? Math.max(0, highlight - 1) : 0;
  const to = compact && hasHl ? Math.min(syllables.length, highlight + 2) : syllables.length;
  const shown = syllables.slice(from, to);

  const label = hasHl
    ? t.trainer.curveLabel(syllables[highlight].py, syllables[highlight].spoken ?? syllables[highlight].tone, userTones?.[highlight])
    : `${t.trainer.curveLabelAll}: ${syllables.map((s) => s.py).join(' ')}`;

  const n = shown.length;
  // Beschriftung bleibt in fester Größe (HTML); bei vielen Silben nur bis zur Untergrenze 13 px.
  const small = n > 6;

  return (
    <div className={styles.wrap} role="img" aria-label={label} style={{ maxWidth: n * CELL }}>
      <div className={styles.cells} style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }} aria-hidden="true">
        {shown.map((s, k) => {
          const abs = from + k;
          const isHl = hasHl && abs === highlight;
          return (
            <span key={abs} data-testid="tone-cell" className={`${styles.cell} ${isHl ? styles.cellHl : ''}`}>
              <span className={styles.slot} />
              <span className={`${styles.py} ${small ? styles.pySmall : ''} ${isHl ? styles.pyHl : ''}`}>{s.py}</span>
            </span>
          );
        })}
      </div>
      <svg className={styles.curve} viewBox={`0 0 ${n * CELL} ${H}`} preserveAspectRatio="none" aria-hidden="true">
        {shown.map((s, k) => (
          <g key={from + k}>
            <path className={styles.model} d={pathFor(s.spoken ?? s.tone, k)} />
            {userTones?.[from + k] !== undefined && <path className={styles.user} d={pathFor(userTones[from + k], k)} />}
          </g>
        ))}
      </svg>
    </div>
  );
}
