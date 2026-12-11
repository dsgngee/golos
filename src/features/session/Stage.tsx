import type { ReactNode } from 'react';
import { t } from '../../content/ru';
import type { Phrase } from '../../data/types';
import { formatDue } from '../../i18n/format';
import { diffDays, today } from '../../store/clock';
import { useStudy } from '../../store/study';
import { GradeChip } from '../../ui/GradeChip';
import { PhraseText } from '../../ui/PhraseText';
import { PrototypeHint } from '../../ui/PrototypeHint';
import { AnalysisPanel } from './AnalysisPanel';
import { CorrectionPanel } from './CorrectionPanel';
import { revealFor, stepsOf, type ItemState } from './machine';
import { nextReview } from './schedule';
import styles from './session.module.css';

interface Props {
  item: ItemState;
  phrase: Phrase;
  /** Schritt `listen`: Die Phrase ist schon einmal erklungen. */
  heard: boolean;
  notices: string[];
  /** Zähler der Versuche: Gleicher Hinweis zweimal hintereinander wird neu gerendert und damit neu angesagt. */
  attempt: number;
  /** Mikrofon verweigert oder nicht vorhanden: Erklärung und Prototyp-Abkürzung. */
  micBlocked: boolean;
  /** Wiederholt nicht erkannt oder Aufnahmefehler: nur die Prototyp-Abkürzung, der Grund steht in `notices`. */
  offerSkip: boolean;
  onSkipRecording(): void;
  onSaySlow(text: string): void;
  /** Stimme der Korrektur-Audios: Klon oder Muster (Label über `CloneTag`). */
  voice: 'clone' | 'sample';
}

const RECORDING_STEPS: ItemState['step'][] = ['speak', 'correction', 'final'];

/**
 * Bühne: Situation, Phrase je nach Schritt verdeckt, darunter das Wechselfeld. Alle Aktionen (Hören, Aufnehmen, Weiter)
 * liegen in der Leiste; die Bühne erklärt nur.
 */
export function Stage({ item, phrase, heard, notices, attempt, micBlocked, offerSkip, onSkipRecording, onSaySlow, voice }: Props) {
  const reveal = revealFor(item);
  const prev = useStudy((s) => s.review[item.phraseId]);
  const showFocus = item.firstGrade === 'work' && (item.step === 'analysis' || item.step === 'correction');
  // Im ersten Schritt steht die Situation groß als Satz, danach nur noch als Etikett.
  const firstStep = stepsOf(item)[0] === item.step;

  let swap: ReactNode = null;
  switch (item.step) {
    case 'context':
      swap = <p className={styles.lead}>{t.session.contextReview}</p>;
      break;
    case 'listen':
      swap = <p className={styles.lead}>{heard ? t.session.listenAgain : t.session.listenHint}</p>;
      break;
    case 'reveal':
      swap = <p className={styles.lead}>{t.session.revealHint}</p>;
      break;
    case 'analysis':
      swap = <AnalysisPanel phrase={phrase} grade={item.firstGrade ?? 'good'} usedHint={item.usedHint} />;
      break;
    case 'correction':
      swap = <CorrectionPanel phrase={phrase} tries={item.correctionTries} lastGrade={item.lastGrade} voice={voice} onSay={onSaySlow} />;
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
        </>
      );
      break;
    }
  }

  const recordingStep = RECORDING_STEPS.includes(item.step);
  const skip = <PrototypeHint onClick={onSkipRecording}>{t.session.continueWithout}</PrototypeHint>;
  return (
    <div className={styles.stage}>
      {firstStep ? (
        <div className={styles.scene}>
          <p className={styles.situation}>{phrase.situation.split(' · ')[0]}</p>
          <p className={styles.sceneText}>{phrase.scene}</p>
        </div>
      ) : (
        <p className={styles.situation}>{phrase.situation}</p>
      )}
      {item.kind === 'review' && !reveal.hanzi ? (
        <div className={styles.cue}>
          <p className={styles.cueText}>{t.session.sayFromMemory(phrase.ru)}</p>
          <PhraseText phrase={phrase} reveal={reveal} showRu={false} size="stage" />
        </div>
      ) : (
        <PhraseText phrase={phrase} reveal={reveal} highlight={showFocus ? phrase.attempts?.[0].focus?.syllable : undefined} size="stage" />
      )}
      {swap && (
        <div key={`${item.phraseId}:${item.step}`} className={styles.swap}>
          {swap}
        </div>
      )}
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
