import type { ReactNode } from 'react';
import { t } from '../../content/ru';
import type { Phrase } from '../../data/types';
import { formatDue } from '../../i18n/format';
import { diffDays, today } from '../../store/clock';
import { useStudy } from '../../store/study';
import { Button } from '../../ui/Button';
import { GradeChip } from '../../ui/GradeChip';
import { PhraseText } from '../../ui/PhraseText';
import { PrototypeHint } from '../../ui/PrototypeHint';
import { AnalysisPanel } from './AnalysisPanel';
import { CorrectionPanel } from './CorrectionPanel';
import { revealFor, type ItemState } from './machine';
import { nextReview } from './schedule';
import styles from './session.module.css';

interface Props {
  item: ItemState;
  phrase: Phrase;
  isLast: boolean;
  /** Aufnahme läuft oder wird verarbeitet: Weiter-Knöpfe warten. */
  busy: boolean;
  /** Im Schritt `listen` erst nach Ende der Ausgabe. */
  outputDone: boolean;
  notices: string[];
  /** Zähler der Versuche: Gleicher Hinweis zweimal hintereinander wird neu gerendert und damit neu angesagt. */
  attempt: number;
  /** Mikrofon verweigert oder nicht vorhanden: Erklärung und Prototyp-Abkürzung. */
  micBlocked: boolean;
  /** Wiederholt nicht erkannt oder Aufnahmefehler: nur die Prototyp-Abkürzung, der Grund steht in `notices`. */
  offerSkip: boolean;
  onNext(): void;
  onComplete(): void;
  onSkipRecording(): void;
  onSaySlow(text: string): void;
  /** Stimme der Korrektur-Audios: Klon oder Muster (Label über `CloneTag`). */
  voice: 'clone' | 'sample';
}

const RECORDING_STEPS: ItemState['step'][] = ['speak', 'correction', 'final'];

/** Bühne: Situation, Phrase je nach Schritt verdeckt, darunter das Wechselfeld. */
export function Stage({ item, phrase, isLast, busy, outputDone, notices, attempt, micBlocked, offerSkip, onNext, onComplete, onSkipRecording, onSaySlow, voice }: Props) {
  const reveal = revealFor(item);
  const prev = useStudy((s) => s.review[item.phraseId]);
  const showFocus = item.firstGrade === 'work' && (item.step === 'analysis' || item.step === 'correction');
  const next = (enabled = true) => (
    <Button onClick={onNext} disabled={!enabled || busy}>
      {t.session.next}
    </Button>
  );

  let swap: ReactNode;
  switch (item.step) {
    case 'context':
      swap = (
        <>
          <p className={styles.lead}>{item.kind === 'new' ? t.session.contextNew : t.session.contextReview}</p>
          {next()}
        </>
      );
      break;
    case 'listen':
      swap = (
        <>
          <p className={styles.lead}>{t.session.listenHint}</p>
          {next(outputDone)}
        </>
      );
      break;
    case 'speak':
      swap = (
        <>
          {item.kind === 'new' && <p className={styles.prompt}>{t.session.sayAloud}</p>}
          <p className={styles.note}>{t.session.micHint}</p>
        </>
      );
      break;
    case 'reveal':
      swap = (
        <>
          <p className={styles.lead}>{t.session.revealHint}</p>
          {next()}
        </>
      );
      break;
    case 'analysis':
      swap = (
        <>
          <AnalysisPanel phrase={phrase} grade={item.firstGrade ?? 'good'} usedHint={item.usedHint} />
          {next()}
        </>
      );
      break;
    case 'correction':
      swap = (
        <>
          <CorrectionPanel phrase={phrase} tries={item.correctionTries} lastGrade={item.lastGrade} voice={voice} onSay={onSaySlow} />
          {next(item.correctionTries > 0)}
        </>
      );
      break;
    case 'final':
      swap = (
        <>
          <p className={styles.prompt}>{t.session.finalHint}</p>
          <p className={styles.note}>{t.session.micHint}</p>
        </>
      );
      break;
    case 'next': {
      const grade = item.finalGrade ?? 'work';
      const due = nextReview(prev, grade, today()).due;
      swap = (
        <>
          <div className={styles.panelTop}>
            <GradeChip grade={grade} />
          </div>
          {grade === 'work' && <p className={styles.lead}>{t.session.backTomorrow}</p>}
          <p className={styles.monoMuted}>{t.session.nextReview(formatDue(diffDays(due, today())))}</p>
          <Button onClick={onComplete}>{isLast ? t.session.finish : t.session.nextPhrase}</Button>
        </>
      );
      break;
    }
  }

  const recordingStep = RECORDING_STEPS.includes(item.step);
  const skip = <PrototypeHint onClick={onSkipRecording}>{t.session.continueWithout}</PrototypeHint>;
  return (
    <div className={styles.stage}>
      <p className={styles.situation}>{phrase.situation}</p>
      {item.kind === 'review' && !reveal.hanzi ? (
        <div className={styles.cue}>
          <p className={styles.cueText}>{t.session.sayFromMemory(phrase.ru)}</p>
          <span className={styles.hiddenNote}>{t.session.revealLater}</span>
        </div>
      ) : (
        <PhraseText phrase={phrase} reveal={reveal} highlight={showFocus ? phrase.attempts?.[0].focus?.syllable : undefined} size="stage" />
      )}
      <div key={`${item.phraseId}:${item.step}`} className={styles.swap}>
        {swap}
      </div>
      {micBlocked && recordingStep && (
        <div className={styles.blocked}>
          <p className={styles.lead}>{t.mic.denied}</p>
          <div>{skip}</div>
        </div>
      )}
      {!micBlocked && offerSkip && recordingStep && <div>{skip}</div>}
      <div role="status" aria-live="polite" className={styles.status}>
        {notices.map((n) => (
          <p key={`${attempt}:${n}`}>{n}</p>
        ))}
      </div>
    </div>
  );
}
