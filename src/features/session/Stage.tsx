import { useEffect, useRef, useState, type ReactNode } from 'react';
import { t } from '../../content/ru';
import type { Phrase } from '../../data/types';
import { formatDue } from '../../i18n/format';
import { diffDays, today } from '../../store/clock';
import { useStudy } from '../../store/study';
import { GradeResult } from '../../ui/GradeResult';
import { PhraseText } from '../../ui/PhraseText';
import { PrototypeHint } from '../../ui/PrototypeHint';
import { SyllableStrip } from '../../ui/SyllableStrip';
import { AnalysisPanel } from './AnalysisPanel';
import { CorrectionPanel } from './CorrectionPanel';
import { CORRECTION_TRIES, revealFor, type ItemState } from './machine';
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

/** Schritte, in denen die Phrase als große Karte steht (bis zur Auflösung). Danach wird sie zur Silbenleiste. */
const CARD_STEPS: ItemState['step'][] = ['context', 'listen', 'speak', 'reveal'];

/** So weit darf die große Leiste oben unter den Rand rutschen, bevor der Kopf erscheint: etwa ein halbes Zeichen. */
const STICKY_SLACK = 16;

/**
 * Silbenleiste im Schritt `analysis` beobachten: Sobald ihre oberste Reihe Zeichen oben aus dem Bild rutscht, erscheint
 * die kompakte Leiste als haftender Kopf. So wird die Phrase nie angeschnitten, auch wenn der Inhalt kaum scrollt.
 */
function useScrolledPast(active: boolean, key: string) {
  const ref = useRef<HTMLDivElement>(null);
  const [past, setPast] = useState(false);
  useEffect(() => {
    setPast(false);
    const el = ref.current;
    const root = el?.closest(`.${styles.scroll}`);
    if (!active || !el || !root) return;
    const check = () => setPast(el.getBoundingClientRect().top < root.getBoundingClientRect().top - STICKY_SLACK);
    root.addEventListener('scroll', check, { passive: true });
    check();
    return () => root.removeEventListener('scroll', check);
  }, [active, key]);
  return { ref, past };
}

/**
 * Bühne. Bis zur Auflösung (Schritte 1–3) steht oben die Situation und die Phrase als große Karte; was sich je Schritt
 * ändert, steht unter der Linie im Wechselfeld. Ab der Analyse wird die Phrase zur Silbenleiste: in der Analyse groß und eins
 * mit der Analyse (beim Scrollen haftet oben die kompakte Leiste), danach kompakt mit der Tonkurve als Marker hinter
 * den Zeichen. Alle Aktionen liegen in der Leiste.
 */
export function Stage({ item, phrase, heard, notices, attempt, micBlocked, offerSkip, onSkipRecording, onSaySlow, voice, instructionId }: Props) {
  const reveal = revealFor(item);
  const prev = useStudy((s) => s.review[item.phraseId]);
  const showFocus = item.firstGrade === 'work' && (item.step === 'analysis' || item.step === 'correction');
  const veiled = (['ru', 'hanzi', 'pinyin'] as const).filter((p) => !reveal[p]);
  const review = item.kind === 'review';
  const highlight = showFocus ? phrase.attempts?.[0].focus?.syllable : undefined;
  const sticky = useScrolledPast(item.step === 'analysis', `${item.phraseId}:${item.step}`);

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
      // Steht mit auf der Karte, siehe unten.
      break;
    case 'correction':
      swap = (
        <>
          <div className={styles.taskHead}>
            {instruction(t.session.saySyllable)}
            <span className={styles.monoMuted}>{t.session.triesOf(item.correctionTries, CORRECTION_TRIES)}</span>
          </div>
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
          <GradeResult grade={grade} />
          {grade === 'work' && <p className={styles.lead}>{t.session.backTomorrow}</p>}
          <p className={styles.monoMuted}>{t.session.nextReview(formatDue(diffDays(due, today())))}</p>
        </>
      );
      break;
    }
  }

  const recordingStep = RECORDING_STEPS.includes(item.step);
  const skip = <PrototypeHint onClick={onSkipRecording}>{t.session.continueWithout}</PrototypeHint>;
  let phraseView: ReactNode;
  if (CARD_STEPS.includes(item.step)) {
    phraseView = (
      <>
        <p className={styles.situation}>{phrase.situation}</p>
        <section className={styles.card} aria-label={t.session.phrase}>
          <span className={styles.cardLabel} aria-hidden="true">
            {t.session.phrase}
          </span>
          <PhraseText phrase={phrase} reveal={reveal} size="stage" ruFirst veiledNote={false} />
        </section>
        <hr className={styles.divider} />
        <div key={`${item.phraseId}:${item.step}`} className={styles.swap}>
          {swap}
        </div>
      </>
    );
  } else if (item.step === 'analysis') {
    phraseView = (
      <>
        <div className={styles.stickyHost}>
          {sticky.past && (
            <div className={styles.stickyBar}>
              <SyllableStrip phrase={phrase} variant="compact" highlight={highlight} decorative />
            </div>
          )}
        </div>
        <section key={`${item.phraseId}:${item.step}`} className={`${styles.card} ${styles.swap}`} aria-label={t.session.phrase}>
          <p className={styles.cardRu}>{phrase.ru}</p>
          <div ref={sticky.ref}>
            <SyllableStrip phrase={phrase} variant="full" highlight={highlight} userTones={phrase.attempts?.[0].userTones} />
          </div>
          <AnalysisPanel phrase={phrase} grade={item.firstGrade ?? 'good'} usedHint={item.usedHint} />
        </section>
      </>
    );
  } else {
    phraseView = (
      <>
        <section aria-label={t.session.phrase}>
          <SyllableStrip phrase={phrase} variant="compact" highlight={highlight} />
        </section>
        <div key={`${item.phraseId}:${item.step}`} className={styles.swap}>
          {swap}
        </div>
      </>
    );
  }

  return (
    <div className={styles.stage}>
      {phraseView}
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
