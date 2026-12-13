import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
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
import { MicButton } from '../../ui/MicButton';
import { StepBar } from '../../ui/StepBar';
import { BottomBar, RoundButton } from './BottomBar';
import { canGoTo, CORRECTION_TRIES, initItem, reduce, SKIP_AFTER_UNRECOGNIZED, stepIndex, stepsOf, type ItemEvent } from './machine';
import { prepareQueue, type SessionTarget } from './queue';
import { SessionSummary } from './SessionSummary';
import { useSessionItem } from './sessionItem';
import { Stage } from './Stage';
import { useRecorder } from './useRecorder';
import styles from './session.module.css';

/** Zwei Tipps auf den Mittelknopf in kürzerem Abstand gelten als einer (Doppeltippen). */
const DOUBLE_TAP_MS = 450;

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
  // Schritt `listen`: Die Phrase klingt gerade (`playing`) bzw. hat schon einmal geklungen (`heard`).
  const [playing, setPlaying] = useState(false);
  const [heard, setHeard] = useState(false);
  // Jeder Schrittwechsel macht ältere Ausgaben ungültig, damit ihr Ende nicht den neuen Schritt verändert.
  const playToken = useRef(0);
  // Sperre gegen Doppeltippen: Der Mittelknopf wechselt seine Funktion, ein zweiter Tipp soll nicht die neue auslösen.
  const lastPress = useRef(-Infinity);
  const promptId = useId();
  const instructionId = useId();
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

  // `reveal` spricht beim Betreten einmal automatisch; in `listen` startet der Mittelknopf die Ausgabe.
  const step = item?.step;
  useEffect(() => {
    setSilentNotice(false);
    setMisses(0);
    setPlaying(false);
    setHeard(false);
    playToken.current++;
    // Neuer Schritt beginnt oben; ging der Fokus mit dem alten Knopf verloren, bleibt er im Ablauf.
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = 0;
      if (document.activeElement === document.body) el.focus({ preventScroll: true });
    }
    if (!item || step !== 'reveal') return;
    void say(phraseById(item.phraseId).hanzi);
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
  const micBlocked = rec.state === 'denied' || rec.state === 'unavailable';
  const mic = rec.state === 'recording' ? 'recording' : rec.state === 'processing' ? 'processing' : micOn && !micBlocked ? 'idle' : 'disabled';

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
  const steps = stepsOf(item);
  const onClose = () => (done > 0 || item.step !== steps[0] ? setConfirm(true) : close());
  // Ausgabe der ganzen Phrase; im Schritt `listen` gilt sie danach als gehört.
  const playPhrase = () => {
    const token = playToken.current;
    const inListen = item.step === 'listen';
    if (inListen) setPlaying(true);
    void say(phrase.hanzi).then(() => {
      if (!inListen || token !== playToken.current) return;
      setPlaying(false);
      setHeard(true);
    });
  };
  const onClone = () => {
    if (item.kind === 'review' && item.step === 'speak') dispatch({ type: 'hint' });
    playPhrase();
  };
  // Tipp auf ein erledigtes Segment: zurück zu diesem Schritt. Während der Aufnahme bleibt die Leiste Anzeige.
  const onStep = (i: number) => {
    cancelSpeech();
    dispatch({ type: 'goto', step: steps[i] });
  };
  const onMe = () => {
    const last = useClips.getState().forPhrase(item.phraseId).at(-1);
    if (last) void playClip(last.url);
  };

  // Mittelknopf: der einzige Hauptknopf. Mikrofon, wenn gesprochen werden soll, sonst Hören bzw. Weiter.
  const guard = (fn: () => void) => () => {
    const now = Date.now();
    if (now - lastPress.current < DOUBLE_TAP_MS) return;
    lastPress.current = now;
    fn();
  };
  const next = guard(() => dispatch({ type: 'next' }));
  const round = (key: string, icon: 'play' | 'arrow' | 'wave', label: string, onPress: () => void, busy = false) => ({
    center: <RoundButton key={key} icon={icon} label={label} onPress={onPress} busy={busy} />,
    under: (
      <span className={styles.underLabel} aria-hidden="true">
        {label}
      </span>
    ),
  });
  let bar: { center: ReactNode; under?: ReactNode; prompt?: { id: string; text: string; live?: boolean } };
  if (busy || ['speak', 'final'].includes(item.step) || (item.step === 'correction' && item.correctionTries === 0)) {
    // Was zu tun ist, steht als Anweisung unter der Karte; die Blase erscheint nur während der Aufnahme.
    bar = {
      center: (
        <MicButton
          key="mic"
          state={mic}
          onPress={guard(() => (rec.state === 'recording' ? rec.stop() : rec.start()))}
          level={rec.level}
          pulse
          describedBy={mic === 'recording' ? promptId : mic === 'idle' ? instructionId : undefined}
        />
      ),
      prompt: mic === 'recording' ? { id: promptId, text: t.session.speakNow, live: true } : undefined,
    };
  } else if (item.step === 'listen') {
    bar = heard
      ? round('next', 'arrow', t.session.next, next)
      : playing
        ? round('playing', 'wave', t.session.listening, () => {}, true)
        : round('listen', 'play', t.session.listen, guard(playPhrase));
  } else if (item.step === 'correction') {
    bar = round('next', 'arrow', t.session.next, next);
    if (item.correctionTries < CORRECTION_TRIES && !micBlocked) {
      bar.under = (
        <button type="button" className={styles.again} onClick={guard(() => rec.start())}>
          <Icon name="mic" size={16} />
          {t.session.again}
        </button>
      );
    }
  } else if (item.step === 'next') {
    bar = round('complete', 'arrow', done + 1 >= total ? t.session.finish : t.session.nextPhrase, guard(complete));
  } else {
    bar = round('next', 'arrow', t.session.next, next);
  }

  return (
    <>
      <Head onClose={onClose} counter={t.session.phraseOf(done + 1, total)} mode={item.kind === 'review' ? t.session.reviewMode : undefined}>
        <StepBar
          index={stepIndex(item)}
          total={steps.length}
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
          heard={heard}
          notices={notices}
          attempt={attempt}
          micBlocked={micBlocked}
          offerSkip={misses >= SKIP_AFTER_UNRECOGNIZED || rec.state === 'error'}
          onSkipRecording={() => {
            setAttempt((a) => a + 1);
            setMisses(0);
            dispatch({ type: 'recorded', silent: false }, false);
          }}
          onSaySlow={(text) => void say(text, 'slow')}
          voice={voice}
          instructionId={instructionId}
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
        center={bar.center}
        under={bar.under}
        prompt={bar.prompt}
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

function Head({ onClose, counter, mode, children }: { onClose(): void; counter?: string; mode?: string; children?: ReactNode }) {
  return (
    <header className={styles.head}>
      <div className={styles.headRow}>
        <button type="button" className={styles.close} aria-label={t.flow.close} onClick={onClose}>
          <Icon name="close" size={24} />
        </button>
        {counter && (
          <span className={styles.counter}>
            {/* Modus und Zähler als eigene Teile (Wiederholung · Phrase 1 / 10). */}
            {mode && <span>{mode} · </span>}
            <span>{counter}</span>
          </span>
        )}
      </div>
      {children}
    </header>
  );
}
