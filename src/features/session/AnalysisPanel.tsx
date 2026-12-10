import { useId, useState } from 'react';
import { t } from '../../content/ru';
import type { Attempt, Grade, Phrase } from '../../data/types';
import { GradeChip } from '../../ui/GradeChip';
import { Icon } from '../../ui/icons';
import { LevelMark } from '../../ui/LevelMark';
import { ToneCurve } from '../../ui/ToneCurve';
import styles from './session.module.css';

const DIMENSIONS: (keyof Attempt['details'])[] = ['rhythm', 'sound', 'intonation', 'fluency', 'completeness'];

/** Text des Hauptfehlers; die Silbe am Anfang wird hervorgehoben. */
export function FocusText({ text, py }: { text: string; py: string }) {
  const rest = text.startsWith(py) ? text.slice(py.length) : ` ${text}`;
  return (
    <p className={styles.focusText}>
      <b>{py}</b>
      {rest}
    </p>
  );
}

/** Schritt `analysis`: Bewertung, Tonkurve Vorbild gegen Versuch 1, nur der größte Fehler, Details auf Wunsch. */
export function AnalysisPanel({ phrase, grade, usedHint }: { phrase: Phrase; grade: Grade; usedHint: boolean }) {
  const [open, setOpen] = useState(false);
  const detailsId = useId();
  const attempt = phrase.attempts?.[0];
  const focus = grade === 'work' ? attempt?.focus : undefined;
  return (
    <div className={styles.panel}>
      <div className={styles.panelTop}>
        <GradeChip grade={grade} />
        {focus && <span className={styles.monoMuted}>{t.session.main}</span>}
      </div>
      <ToneCurve syllables={phrase.syllables} userTones={attempt?.userTones} highlight={focus?.syllable} />
      {focus && <FocusText text={focus.text} py={phrase.syllables[focus.syllable].py} />}
      {!focus && usedHint && grade === 'work' && <p className={styles.focusText}>{t.session.hintUsed}</p>}
      {attempt && (
        <>
          <button type="button" className={styles.disclosure} aria-expanded={open} aria-controls={detailsId} onClick={() => setOpen((o) => !o)}>
            {t.session.details}
            <span className={open ? styles.chevOpen : styles.chev}>
              <Icon name="chevronDown" size={16} />
            </span>
          </button>
          <ul id={detailsId} className={styles.details} hidden={!open}>
            {DIMENSIONS.map((d) => (
              <li key={d} className={styles.detailRow}>
                <span>{t.session.dimensions[d]}</span>
                <LevelMark level={attempt.details[d]} withLabel />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
