import { t } from '../../content/ru';
import type { Grade, Phrase } from '../../data/types';
import { isCjk } from '../../i18n/pinyin';
import { GradeChip } from '../../ui/GradeChip';
import { Icon } from '../../ui/icons';
import { CORRECTION_TRIES } from './machine';
import styles from './session.module.css';

interface Props {
  phrase: Phrase;
  tries: number;
  lastGrade?: Grade;
  /** Die Korrektur spricht immer langsam. */
  onSay(text: string): void;
}

/** Index der Fehlersilbe aus Versuch 1; ohne Angabe (Hinweis genutzt) die erste Silbe. */
export function focusSyllable(phrase: Phrase): number {
  return phrase.attempts?.[0].focus?.syllable ?? 0;
}

/** Schritt `correction`: nur die Fehlerstelle, langsam vorsprechen, Minimalpaar, 2–3 Versuche. */
export function CorrectionPanel({ phrase, tries, lastGrade, onSay }: Props) {
  const idx = focusSyllable(phrase);
  const syl = phrase.syllables[idx];
  const hanzi = [...phrase.hanzi].filter(isCjk)[idx] ?? phrase.hanzi;
  const pair = phrase.attempts?.[0].focus?.pair;
  return (
    <div className={styles.panel}>
      <div className={styles.panelTop}>
        <span className={styles.monoMuted}>{t.session.triesOf(tries, CORRECTION_TRIES)}</span>
        <span className={styles.monoMuted}>{t.session.duration}</span>
      </div>
      <div className={styles.syllableRow}>
        <span className={styles.syllable}>
          <span className={styles.syllablePy}>{syl.py}</span>
          <span className={styles.syllableHz} lang="zh-Hans">
            {hanzi}
          </span>
        </span>
        <button type="button" className={styles.pill} onClick={() => onSay(hanzi)} aria-label={`${t.session.playSlow}: ${syl.py}`}>
          <Icon name="play" size={14} />
          {t.session.slow}
        </button>
      </div>
      {pair && (
        <div className={styles.pairRow}>
          <span className={styles.monoMuted}>{t.session.pair}</span>
          {pair.map((p) => (
            <button key={p} type="button" className={styles.pill} onClick={() => onSay(p)}>
              <Icon name="play" size={14} />
              {p}
            </button>
          ))}
        </div>
      )}
      <p className={styles.note}>{t.session.correctionHint}</p>
      {tries > 0 && lastGrade && lastGrade !== 'unrecognized' && (
        <div>
          <GradeChip grade={lastGrade} />
        </div>
      )}
    </div>
  );
}
