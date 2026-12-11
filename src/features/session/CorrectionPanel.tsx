import { t } from '../../content/ru';
import type { Grade, Phrase } from '../../data/types';
import { isCjk } from '../../i18n/pinyin';
import { CloneTag } from '../../ui/CloneTag';
import { GradeChip } from '../../ui/GradeChip';
import { Icon } from '../../ui/icons';
import { CORRECTION_TRIES } from './machine';
import styles from './session.module.css';

interface Props {
  phrase: Phrase;
  tries: number;
  lastGrade?: Grade;
  /** Wer spricht: Klon (`t.trainer.clone`) oder, solange es keinen Klon gibt, Muster (`t.trainer.sample`). */
  voice: 'clone' | 'sample';
  /** Die Korrektur spricht immer langsam. */
  onSay(text: string): void;
}

/** Index der Fehlersilbe aus Versuch 1; ohne Angabe (Hinweis genutzt) die erste Silbe. */
export function focusSyllable(phrase: Phrase): number {
  return phrase.attempts?.[0].focus?.syllable ?? 0;
}

/** Zielform des Minimalpaars in Hanzi, falls vorhanden (ein oder mehrere Zeichen). */
function slowTarget(phrase: Phrase): string | undefined {
  const target = phrase.attempts?.[0].focus?.pairHanzi?.[0];
  return target && isCjk([...target][0]) ? target : undefined;
}

/**
 * Text für den Knopf `t.session.slow`: immer die Zielform des Minimalpaars, wenn sie Hanzi hat. Ein einzelnes Zeichen ist
 * ein Homophon im richtigen Ton (z. B. 航 statt 行, das die TTS oft als xíng liest). Mehrere Zeichen (你好, 不太) spricht
 * die TTS ganz, damit Tonsandhi und die Regel für 不 hörbar sind; das isolierte Zeichen klänge im Fehlerton.
 * Ohne Zielform in Hanzi das Zeichen der Fehlersilbe aus der Phrase.
 */
export function slowText(phrase: Phrase): string {
  const target = slowTarget(phrase);
  if (target) return target;
  return [...phrase.hanzi].filter(isCjk)[focusSyllable(phrase)] ?? phrase.hanzi;
}

/** Schritt `correction`: nur die Fehlerstelle, langsam vorsprechen, Minimalpaar, 2–3 Versuche. */
export function CorrectionPanel({ phrase, tries, lastGrade, voice, onSay }: Props) {
  const idx = focusSyllable(phrase);
  const syl = phrase.syllables[idx];
  const hanzi = [...phrase.hanzi].filter(isCjk)[idx] ?? phrase.hanzi;
  const focus = phrase.attempts?.[0].focus;
  const pair = focus?.pair;
  // Der Name nennt, was erklingt: die Zielform des Paars oder die Silbe der Phrase.
  const slowLabel = slowTarget(phrase) && pair ? pair[0] : syl.py;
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
        <button
          type="button"
          className={styles.pill}
          onClick={() => onSay(slowText(phrase))}
          aria-label={`${t.session.playSlow}: ${slowLabel} · ${t.trainer[voice]}`}
        >
          <Icon name="play" size={14} />
          {t.session.slow}
          <CloneTag kind={voice} />
        </button>
      </div>
      {pair && (
        <div className={styles.pairRow}>
          <span className={styles.monoMuted}>{t.session.pair}</span>
          {pair.map((p, i) => {
            // Die TTS bekommt immer Hanzi im passenden Ton, nie Pinyin. Ohne Hanzi ist die Seite nur Text.
            const h = focus?.pairHanzi?.[i];
            return h ? (
              <button key={p} type="button" className={styles.pill} onClick={() => onSay(h)}>
                <Icon name="play" size={14} />
                {/* Leerzeichen vor dem Label: Silbe und Label bleiben im Namen getrennte Wörter. */}
                {p} <CloneTag kind={voice} />
              </button>
            ) : (
              <span key={p} className={styles.pairText}>
                {p}
              </span>
            );
          })}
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
