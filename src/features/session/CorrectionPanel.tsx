import { t } from '../../content/ru';
import type { Grade, Phrase } from '../../data/types';
import { isCjk } from '../../i18n/pinyin';
import { CloneTag } from '../../ui/CloneTag';
import { GradeResult } from '../../ui/GradeResult';
import { Icon } from '../../ui/icons';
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
 * Text für die Zielseite des Minimalpaars: immer die Zielform des Minimalpaars, wenn sie Hanzi hat. Ein einzelnes Zeichen ist
 * ein Homophon im richtigen Ton (z. B. 航 statt 行, das die TTS oft als xíng liest). Mehrere Zeichen (你好, 不太) spricht
 * die TTS ganz, damit Tonsandhi und die Regel für 不 hörbar sind; das isolierte Zeichen klänge im Fehlerton.
 * Ohne Zielform in Hanzi das Zeichen der Fehlersilbe aus der Phrase.
 */
export function slowText(phrase: Phrase): string {
  const target = slowTarget(phrase);
  if (target) return target;
  return [...phrase.hanzi].filter(isCjk)[focusSyllable(phrase)] ?? phrase.hanzi;
}

/** Schritt `correction`: nur die Fehlerstelle, Minimalpaar mit Rollen (Ziel · eigener Fehler), 2–3 Versuche. */
export function CorrectionPanel({ phrase, tries, lastGrade, voice, onSay }: Props) {
  const idx = focusSyllable(phrase);
  const syl = phrase.syllables[idx];
  const hanzi = [...phrase.hanzi].filter(isCjk)[idx] ?? phrase.hanzi;
  const focus = phrase.attempts?.[0].focus;
  const pair = focus?.pair;
  const voiceName = t.trainer[voice];
  // Die Zielseite spielt immer, was richtig klingt: die Zielform in Hanzi oder das Zeichen der Phrase (`slowText`).
  const target = pair ? pair[0] : syl.py;
  // Mehrsilbige Zielform ohne Hanzi ließe sich nur im Fehlerton vorsprechen: dann nur Text.
  const targetPlayable = !pair || slowTarget(phrase) !== undefined || pair[0] === syl.py;
  const errorHanzi = focus?.pairHanzi?.[1];
  const side = (py: string, role: string, extra: string, onPlay?: () => void) => {
    const body = (
      <span className={styles.pairBody}>
        <span className={styles.pairPy}>{py}</span>
        <span className={styles.pairRole}>{role}</span>
      </span>
    );
    return onPlay ? (
      <button type="button" className={`${styles.pairBtn} ${extra}`} onClick={onPlay} aria-label={t.session.pairPlay(py, role, voiceName)}>
        <Icon name="play" size={14} />
        {body}
      </button>
    ) : (
      // Ohne Hanzi lässt sich die Seite nicht vorsprechen (z. B. Sandhi): nur Text, kein Knopf.
      <span className={`${styles.pairBtn} ${extra} ${styles.pairStatic}`}>{body}</span>
    );
  };
  return (
    <div className={styles.panel}>
      <div className={styles.syllable}>
        <span className={styles.syllablePy}>{syl.py}</span>
        <span className={styles.syllableHz} lang="zh-Hans">
          {hanzi}
        </span>
      </div>
      <div className={styles.pairHead}>
        <span className={styles.monoMuted}>{pair ? t.session.pairHeading : t.session.targetHeading}</span>
        <CloneTag kind={voice} />
      </div>
      <div className={styles.pairGrid}>
        {side(target, t.session.pairTarget, '', targetPlayable ? () => onSay(slowText(phrase)) : undefined)}
        {pair && side(pair[1], t.session.pairYours, styles.pairYours, errorHanzi ? () => onSay(errorHanzi) : undefined)}
      </div>
      <p className={styles.note}>{t.session.correctionHint}</p>
      {tries > 0 && lastGrade && lastGrade !== 'unrecognized' && <GradeResult grade={lastGrade} />}
    </div>
  );
}
