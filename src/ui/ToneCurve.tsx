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
const H = TOP + CURVE_H + 8 + 20;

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
  const width = shown.length * CELL;

  const label = hasHl
    ? t.trainer.curveLabel(syllables[highlight].py, syllables[highlight].spoken ?? syllables[highlight].tone, userTones?.[highlight])
    : `${t.trainer.curveLabelAll}: ${syllables.map((s) => s.py).join(' ')}`;

  return (
    <svg
      className={styles.curve}
      role="img"
      aria-label={label}
      viewBox={`0 0 ${width} ${H}`}
      style={{ width }}
      preserveAspectRatio="xMidYMid meet"
    >
      {shown.map((s, k) => {
        const i = k; // Position im gezeigten Ausschnitt
        const abs = from + k;
        const isHl = hasHl && abs === highlight;
        return (
          <g key={abs}>
            {isHl && <rect className={styles.band} x={i * CELL + 2} y={0} width={CELL - 4} height={H} rx={10} />}
            <path className={styles.model} d={pathFor(s.spoken ?? s.tone, i)} />
            {userTones?.[abs] !== undefined && <path className={styles.user} d={pathFor(userTones[abs], i)} />}
            <text
              className={`${styles.py} ${isHl ? styles.pyHl : ''}`}
              x={i * CELL + CELL / 2}
              y={TOP + CURVE_H + 22}
              textAnchor="middle"
            >
              {s.py}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
