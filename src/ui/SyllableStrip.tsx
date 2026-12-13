import type { Phrase, Tone } from '../data/types';
import { t } from '../content/ru';
import { isCjk } from '../i18n/pinyin';
import { CONTOURS } from './ToneCurve';
import styles from './SyllableStrip.module.css';

const W = 36;
const H = 28;

/** Kontur eines Tons im Feld W × H, dieselben Formen wie in der Tonkurve. */
function tonePath(tone: Tone): string {
  const ys = CONTOURS[tone];
  const pts = ys.map((y, k) => [4 + ((W - 8) * k) / (ys.length - 1), 3 + (y / 60) * (H - 6)] as const);
  if (pts.length === 2) return `M${pts[0][0]} ${pts[0][1]}L${pts[1][0]} ${pts[1][1]}`;
  const [a, b, c] = pts;
  return `M${a[0]} ${a[1]}Q${(a[0] + b[0]) / 2} ${b[1]} ${b[0]} ${b[1]}T${c[0]} ${c[1]}`;
}

interface Props {
  phrase: Pick<Phrase, 'hanzi' | 'syllables'>;
  /**
   * `full`: Zeichen, Pinyin und Tonkurve je Silbe untereinander (Schritt `analysis`).
   * `compact`: kleine Zeichen, die Tonkurve liegt blass als Marker dahinter (haftender Kopf, Schritte danach).
   */
  variant: 'full' | 'compact';
  highlight?: number;
  /** Nur `full`: Weicht der eigene Ton ab, steht das Vorbild gestrichelt und der eigene Ton in Akzent darüber. */
  userTones?: Tone[];
  /** Kopie einer Leiste, die schon im Dokument steht (haftender Kopf): für Screenreader verborgen. */
  decorative?: boolean;
}

/** Die Phrase als Silbenleiste: je Silbe ein Feld, die Fehlersilbe getönt. */
export function SyllableStrip({ phrase, variant, highlight, userTones, decorative }: Props) {
  const chars = [...phrase.hanzi].filter(isCjk);
  // Höchstens 6 (full) bzw. 7 (compact) je Zeile, auf die Zeilen gleichmäßig verteilt: 7 Silben → 4 + 3, nicht 6 + 1.
  const n = phrase.syllables.length;
  const rows = Math.ceil(n / (variant === 'full' ? 6 : 7));
  const cols = Math.max(1, Math.ceil(n / rows));
  return (
    <div
      className={`${styles.strip} ${styles[variant]}`}
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      aria-hidden={decorative || undefined}
      data-testid={`strip-${variant}`}
    >
      {phrase.syllables.map((s, i) => {
        const hl = i === highlight;
        const model = s.spoken ?? s.tone;
        const user = userTones?.[i];
        const off = user !== undefined && user !== model;
        return (
          <div key={i} className={`${styles.cell} ${hl ? styles.hl : ''}`}>
            {variant === 'compact' && (
              <svg className={styles.marker} viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
                <path d={tonePath(model)} />
              </svg>
            )}
            <span className={styles.hz} lang="zh-Hans">
              {chars[i] ?? ''}
            </span>
            <span className={styles.py}>{s.py}</span>
            {variant === 'full' && (
              <svg className={styles.glyph} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t.trainer.curveLabel(s.py, model, user)} focusable="false">
                <path className={off ? styles.modelOff : styles.model} d={tonePath(model)} />
                {off && <path className={styles.user} d={tonePath(user)} />}
              </svg>
            )}
          </div>
        );
      })}
    </div>
  );
}
