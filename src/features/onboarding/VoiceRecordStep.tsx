import { useCallback, useEffect, useRef, useState } from 'react';
import { startMic, SILENCE_PEAK, type MicSession } from '../../audio/mic';
import { t } from '../../content/ru';
import { onboardingReadText } from '../../data/onboarding';
import { Button } from '../../ui/Button';
import { LevelMeter } from '../../ui/LevelMeter';
import { MicButton } from '../../ui/MicButton';
import { PrototypeHint } from '../../ui/PrototypeHint';
import styles from './onboarding.module.css';

const MIN_MS = 5000;
const MAX_MS = 10_000;

type Phase = 'idle' | 'starting' | 'recording' | 'processing' | 'recorded';
type Notice = null | 'tooQuiet' | 'tooShort' | 'failed' | 'denied';

/** Aufnahme der Stimmprobe, auch zum erneuten Aufnehmen aus dem Profil. */
export function VoiceRecordStep({ onDone, onBack }: { onDone(): void; onBack(): void }) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [notice, setNotice] = useState<Notice>(null);
  const [elapsed, setElapsed] = useState(0);
  const [level, setLevel] = useState<number | null>(null);
  const sessionRef = useRef<MicSession | null>(null);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startedRef = useRef(0);
  const aliveRef = useRef(true);
  const stoppingRef = useRef(false);

  const clearTick = () => {
    if (tickRef.current) clearInterval(tickRef.current);
    tickRef.current = null;
  };

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      clearTick();
      sessionRef.current?.cancel();
      sessionRef.current = null;
    };
  }, []);

  const stop = useCallback(async (finishAfter: boolean) => {
    const session = sessionRef.current;
    if (!session || stoppingRef.current) return;
    stoppingRef.current = true;
    clearTick();
    setPhase('processing');
    setLevel(null);
    sessionRef.current = null;
    try {
      const res = await session.stop();
      // Die Probe wird nicht weiter gebraucht.
      URL.revokeObjectURL?.(res.url);
      if (!aliveRef.current) return;
      if (res.peak < SILENCE_PEAK) {
        setNotice('tooQuiet');
        setPhase('idle');
      } else if (res.durationMs < MIN_MS) {
        setNotice('tooShort');
        setPhase('idle');
      } else if (finishAfter) {
        onDone();
      } else {
        setNotice(null);
        setPhase('recorded');
      }
    } catch {
      if (!aliveRef.current) return;
      setNotice('failed');
      setPhase('idle');
    } finally {
      stoppingRef.current = false;
    }
  }, [onDone]);

  const begin = async () => {
    setNotice(null);
    setPhase('starting');
    let session: MicSession;
    try {
      session = await startMic();
    } catch (e) {
      if (!aliveRef.current) return;
      setNotice((e as Error).name === 'failed' ? 'failed' : 'denied');
      setPhase('idle');
      return;
    }
    if (!aliveRef.current) {
      session.cancel();
      return;
    }
    sessionRef.current = session;
    startedRef.current = Date.now();
    setElapsed(0);
    setPhase('recording');
    tickRef.current = setInterval(() => {
      const ms = Date.now() - startedRef.current;
      setElapsed(ms);
      setLevel(sessionRef.current?.level() ?? null);
      if (ms >= MAX_MS) void stop(false);
    }, 100);
  };

  const press = () => {
    if (phase === 'recording') void stop(false);
    else if (phase === 'idle' || phase === 'recorded') void begin();
  };

  const micState = phase === 'recording' ? 'recording' : phase === 'starting' || phase === 'processing' ? 'processing' : 'idle';
  const canFinish = phase === 'recorded' || (phase === 'recording' && elapsed >= MIN_MS);
  const notes: Record<Exclude<Notice, null>, string> = {
    tooQuiet: t.onboarding.tooQuiet,
    tooShort: t.onboarding.tooShort,
    failed: t.onboarding.failed,
    denied: t.mic.denied,
  };

  return (
    <section className={styles.step}>
      <div className={styles.body}>
        <h1 className={styles.title}>{t.onboarding.recordTitle}</h1>
        <p className={styles.lead}>{t.onboarding.recordLead}</p>
        <blockquote className={styles.readText}>{onboardingReadText}</blockquote>
        <LevelMeter level={level === null ? null : Math.min(1, level * 4)} />
        <div className={styles.micRow}>
          <MicButton state={micState} onPress={press} level={level} />
          <span className={styles.timer} aria-hidden="true">
            {phase === 'recording' ? t.onboarding.secondsOf(Math.floor(elapsed / 1000)) : ''}
          </span>
        </div>
        <div role="status" className={styles.status}>
          {notice ? notes[notice] : phase === 'recorded' ? t.onboarding.recordReady : ''}
        </div>
        {notice === 'denied' && (
          <div className={styles.hintRow}>
            <PrototypeHint onClick={onDone}>{t.onboarding.skipRecording}</PrototypeHint>
          </div>
        )}
      </div>
      <div className={styles.cta}>
        <Button disabled={!canFinish} onClick={() => (phase === 'recording' ? void stop(true) : onDone())}>
          {t.common.done}
        </Button>
        <Button variant="plain" onClick={onBack}>
          {t.common.back}
        </Button>
      </div>
    </section>
  );
}
