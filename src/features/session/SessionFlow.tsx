import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { playClip } from '../../audio/playClip';
import { cancelSpeech, speak } from '../../audio/speech';
import { t } from '../../content/ru';
import { phraseById } from '../../data/phrases';
import { useClips } from '../../store/clips';
import { useFlow, type SessionSource } from '../../store/flow';
import { useProto } from '../../store/proto';
import { useSettings } from '../../store/settings';
import { useStudy } from '../../store/study';
import { useVoice, voiceLabel } from '../../store/voice';
import { ActionSheet } from '../../ui/ActionSheet';
import { EmptyState } from '../../ui/EmptyState';
import { Icon } from '../../ui/icons';
import { StepBar } from '../../ui/StepBar';
import { BottomBar } from './BottomBar';
import { canGoTo, CORRECTION_TRIES, initItem, reduce, SKIP_AFTER_UNRECOGNIZED, stepIndex, stepsOf, type ItemEvent } from './machine';
import { prepareQueue, type SessionTarget } from './queue';
import { SessionSummary } from './SessionSummary';
import { useSessionItem } from './sessionItem';
import { Stage } from './Stage';
import { useRecorder } from './useRecorder';
import styles from './session.module.css';

/** Sitzung als feste Bühne: Kopf, Bühne und Leiste bleiben, nur das Wechselfeld tauscht den Inhalt. */
export function SessionFlow({ source }: { source: SessionSource }) {
  const close = useFlow((s) => s.close);
  const [target, setTarget] = useState<SessionTarget | null | undefined>(undefined);
  const slot = useStudy((s) => (target === 'today' ? s.session : target === 'practice' ? s.practice : null));
  const item = useSessionItem((s) => s.item);
  const clone = useVoice((s) => s.clone);
  const sampleRate = useSettings((s) => s.sampleRate);
  const voice = voiceLabel(clone);
  const phraseId = item?.phraseId ?? '';
  const myClips = useClips((s) => s.clips.filter((c) => c.phraseId === phraseId).length);
  const rec = useRecorder(phraseId);
  const [confirm, setConfirm] = useState(false);
  const [outputDone, setOutputDone] = useState(true);
  const [silentNotice, setSilentNotice] = useState(false);
  const silentSeen = useRef(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [attempt, setAttempt] = useState(0);
  // Nicht erkannte Aufnahmen in Folge im aktuellen Schritt.
  const [misses, setMisses] = useState(0);

  // Queue einmal beim Öffnen vorbereiten; das Ergebnis der letzten Sitzung beginnt neu.
  useEffect(() => {
    useSessionItem.getState().reset();
    setTarget(prepareQueue(source));
    return () => cancelSpeech();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Aktuelles Item = queue[done]; beim Öffnen und Neuladen immer ab Schritt 1.
  const done = slot?.done ?? 0;
  const total = slot?.queue.length ?? 0;
  useEffect(() => {
    if (!slot || done >= total) return;
    useSessionItem.getState().set(initItem(slot.queue[done]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, done]);

  // `forceUnrecognized` aus dem Prototyp-Zustand; die Abkürzung ohne Aufnahme übergeht ihn.
  const dispatch = useCallback((e: ItemEvent, forceUnrecognized = useProto.getState().forceUnrecognized) => {
    const it = useSessionItem.getState().item;
    if (!it) return;
    const next = reduce(it, e, { phrase: phraseById(it.phraseId), forceUnrecognized });
    if (next !== it) useSessionItem.getState().set(next);
  }, []);

  useEffect(() => {
    if (!rec.result) return;
    setAttempt((a) => a + 1);
    const miss = rec.result.silent || useProto.getState().forceUnrecognized;
    setMisses((m) => (miss ? m + 1 : 0));
    dispatch({ type: 'recorded', ...rec.result });
  }, [rec.result, dispatch]);

  useEffect(() => {
    if (rec.state === 'error') setAttempt((a) => a + 1);
  }, [rec.state]);

  const say = useCallback(
    (text: string, rate: 'slow' | 'normal' = sampleRate) =>
      speak(text, { voice, rate }).then((r) => {
        if (r.silent && !silentSeen.current) {
          silentSeen.current = true;
          setSilentNotice(true);
        }
        return r;
      }),
    [voice, sampleRate],
  );

  // `listen` und `reveal` sprechen beim Betreten einmal automatisch.
  const step = item?.step;
  useEffect(() => {
    setSilentNotice(false);
    setMisses(0);
    // Neuer Schritt beginnt oben; ging der Fokus mit dem alten Knopf verloren, bleibt er im Ablauf.
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = 0;
      if (document.activeElement === document.body) el.focus({ preventScroll: true });
    }
    if (!item || (step !== 'listen' && step !== 'reveal')) return;
    let live = true;
    setOutputDone(false);
    void say(phraseById(item.phraseId).hanzi).then(() => live && setOutputDone(true));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phraseId, step]);

  if (target === undefined) return null;
  if (target === null || !slot) {
    // Ohne Netz ist die Übung leer, weil neue Phrasen gesperrt sind: das sagt der Text.
    const offline = useProto.getState().offline;
    return (
      <div className={styles.emptyWrap}>
        <EmptyState
          title={offline ? t.offline.short : t.session.emptyTitle}
          body={offline ? t.offline.emptyBody : t.session.emptyBody}
          action={{ label: t.common.close, onClick: close }}
        />
      </div>
    );
  }

  const finish = () => {
    useStudy.getState().endSession(target);
    close();
  };
  if (done >= total) {
    const { results, startedAt } = useSessionItem.getState();
    return (
      <>
        {/* Im Abschluss ist die Sitzung vollständig: × beendet sie wie `t.summary.done`. */}
        <Head onClose={finish} />
        <SessionSummary queue={slot.queue} results={results} startedAt={startedAt} onDone={finish} />
      </>
    );
  }
  if (!item) return null;

  const phrase = phraseById(item.phraseId);
  const busy = rec.state === 'recording' || rec.state === 'processing';
  const micOn =
    item.step === 'speak' || item.step === 'final' || (item.step === 'correction' && item.correctionTries < CORRECTION_TRIES);
  const mic = rec.state === 'recording' ? 'recording' : rec.state === 'processing' ? 'processing' : micOn ? 'idle' : 'disabled';

  const notices: string[] = [];
  if (item.lastGrade === 'unrecognized' && ['speak', 'correction', 'final'].includes(item.step)) notices.push(t.session.unrecognized);
  if (rec.state === 'error') notices.push(t.mic.error);
  if (silentNotice) notices.push(t.speech.silent);

  const complete = () => {
    useSessionItem.getState().addResult({
      phraseId: item.phraseId,
      firstGrade: item.firstGrade,
      finalGrade: item.finalGrade ?? 'work',
      correctionTries: item.correctionTries,
      clipIds: item.clipIds,
    });
    useStudy.getState().completeItem(item.phraseId, item.finalGrade ?? 'work', target);
  };
  const onClose = () => (done > 0 || item.step !== 'context' ? setConfirm(true) : close());
  const onClone = () => {
    if (item.kind === 'review' && item.step === 'speak') dispatch({ type: 'hint' });
    void say(phrase.hanzi);
  };
  // Tipp auf ein erledigtes Segment: zurück zu diesem Schritt. Während der Aufnahme bleibt die Leiste Anzeige.
  const steps = stepsOf(item);
  const onStep = (i: number) => {
    cancelSpeech();
    dispatch({ type: 'goto', step: steps[i] });
  };
  const onMe = () => {
    const last = useClips.getState().forPhrase(item.phraseId).at(-1);
    if (last) void playClip(last.url);
  };

  return (
    <>
      <Head onClose={onClose} counter={t.session.phraseOf(done + 1, total)}>
        <StepBar
          index={stepIndex(item)}
          onSelect={busy ? undefined : onStep}
          canSelect={(i) => canGoTo(item, steps[i])}
          stepName={(i) => t.session.steps[steps[i]]}
        />
        <span className={styles.stepLabel}>{t.session.stepLabel(stepIndex(item) + 1, t.session.steps[item.step])}</span>
      </Head>
      <div ref={scrollRef} tabIndex={-1} className={styles.scroll}>
        <Stage
          item={item}
          phrase={phrase}
          isLast={done + 1 >= total}
          busy={busy}
          outputDone={outputDone}
          notices={notices}
          attempt={attempt}
          micBlocked={rec.state === 'denied' || rec.state === 'unavailable'}
          offerSkip={misses >= SKIP_AFTER_UNRECOGNIZED || rec.state === 'error'}
          onNext={() => dispatch({ type: 'next' })}
          onComplete={complete}
          onSkipRecording={() => {
            setAttempt((a) => a + 1);
            setMisses(0);
            dispatch({ type: 'recorded', silent: false }, false);
          }}
          onSaySlow={(text) => void say(text, 'slow')}
          voice={voice}
        />
      </div>
      <BottomBar
        voice={voice}
        onClone={onClone}
        cloneHint={item.kind === 'review' && item.step === 'speak'}
        cloneEnabled={!(item.kind === 'review' && item.step === 'context')}
        mic={mic}
        onMic={() => (rec.state === 'recording' ? rec.stop() : rec.start())}
        level={rec.level}
        onMe={onMe}
        meEnabled={myClips > 0}
      />
      <ActionSheet
        open={confirm}
        onClose={() => setConfirm(false)}
        title={t.session.endTitle}
        message={t.session.endMessage}
        actions={[
          { label: t.session.endConfirm, onSelect: close },
          { label: t.session.endContinue, onSelect: () => {} },
        ]}
      />
    </>
  );
}

function Head({ onClose, counter, children }: { onClose(): void; counter?: string; children?: ReactNode }) {
  return (
    <header className={styles.head}>
      <div className={styles.headRow}>
        <button type="button" className={styles.close} aria-label={t.flow.close} onClick={onClose}>
          <Icon name="close" size={24} />
        </button>
        {counter && <span className={styles.counter}>{counter}</span>}
      </div>
      {children}
    </header>
  );
}
