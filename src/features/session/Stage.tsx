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
import { revealFor, type ItemState } from './machine';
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
  /** Id der Anweisung im Wechselfeld; das Mikrofon verweist darauf (`aria-describedby`). */
  instructionId: string;
}

const RECORDING_STEPS: ItemState['step'][] = ['speak', 'correction', 'final'];

/**
 * Bühne als feste Karte: Oben steht die Situation, darunter die Phrase auf ihrer Karte. Beides bleibt in allen Schritten
 * an derselben Stelle und in derselben Form, nur verdeckte Teile werden scharf. Was sich je Schritt ändert (Szene,
 * Anweisung, Analyse, Korrektur), steht unter der Linie im Wechselfeld. Alle Aktionen liegen in der Leiste.
 */
export function Stage({ item, phrase, heard, notices, attempt, micBlocked, offerSkip, onSkipRecording, onSaySlow, voice, instructionId }: Props) {
  const reveal = revealFor(item);
  const prev = useStudy((s) => s.review[item.phraseId]);
  const showFocus = item.firstGrade === 'work' && (item.step === 'analysis' || item.step === 'correction');
  const veiled = (['ru', 'hanzi', 'pinyin'] as const).filter((p) => !reveal[p]);
  const review = item.kind === 'review';

  // Anweisung: was jetzt zu tun ist, als Satz über dem Rest des Wechselfelds.
  const instruction = (text: string) => (
    <p id={instructionId} className={styles.instruction}>
      {text}
    </p>
  );
  const veiledNote = veiled.length > 0 && <p className={styles.note}>{t.session.veiled(veiled)}</p>;

  let swap: ReactNode = null;
  switch (item.step) {
    case 'context':
      swap = (
        <>
          <p className={styles.sceneText}>{phrase.scene}</p>
          <p className={styles.lead}>{t.session.contextReview}</p>
          {veiledNote}
        </>
      );
      break;
    case 'listen':
      swap = (
        <>
          <p className={styles.sceneText}>{phrase.scene}</p>
          <p className={styles.lead}>{heard ? t.session.listenAgain : t.session.listenHint}</p>
          {veiledNote}
        </>
      );
      break;
    case 'speak':
      swap = (
        <>
          {instruction(review ? t.session.sayInChinese : t.session.sayAloud)}
          <p className={styles.lead}>{t.session.micHow}</p>
          {review && <p className={styles.note}>{t.session.hintCost}</p>}
          {veiledNote}
        </>
      );
      break;
    case 'reveal':
      swap = <p className={styles.lead}>{t.session.revealHint}</p>;
      break;
    case 'analysis':
      swap = <AnalysisPanel phrase={phrase} grade={item.firstGrade ?? 'good'} usedHint={item.usedHint} />;
      break;
    case 'correction':
      swap = (
        <>
          {instruction(t.session.saySyllable)}
          <CorrectionPanel phrase={phrase} tries={item.correctionTries} lastGrade={item.lastGrade} voice={voice} onSay={onSaySlow} />
        </>
      );
      break;
    case 'final':
      swap = instruction(t.session.finalHint);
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
      <p className={styles.situation}>{phrase.situation}</p>
      <section className={styles.card} aria-label={t.session.phrase}>
        <span className={styles.cardLabel} aria-hidden="true">
          {t.session.phrase}
        </span>
        <PhraseText
          phrase={phrase}
          reveal={reveal}
          highlight={showFocus ? phrase.attempts?.[0].focus?.syllable : undefined}
          size="stage"
          ruFirst
          veiledNote={false}
        />
      </section>
      <hr className={styles.divider} />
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
