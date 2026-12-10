import { useCallback, useEffect, useRef, useState } from 'react';
import { SILENCE_PEAK, startMic, type MicSession } from '../../audio/mic';
import { useClips } from '../../store/clips';
import { today } from '../../store/clock';

export const AUTO_STOP_MS = 8000;
export const PROCESSING_MS = 600;
const POLL_MS = 100;

export type RecorderState = 'idle' | 'recording' | 'processing' | 'denied' | 'unavailable' | 'error';
export interface RecorderResult {
  silent: boolean;
  clipId?: string;
}

export interface Recorder {
  state: RecorderState;
  level: number | null;
  start(): void;
  stop(): void;
  result: RecorderResult | null;
}

/**
 * Aufnahme für die Sitzung: einmal tippen startet, nochmal tippen stoppt, nach 8 s stoppt sie selbst.
 * Stille (Spitzenpegel unter SILENCE_PEAK) ergibt `{ silent: true }` ohne Clip.
 * Beim Unmount wird alles aufgeräumt, nichts bleibt in „Aufnahme läuft“ hängen.
 */
export function useRecorder(phraseId: string): Recorder {
  const [state, setState] = useState<RecorderState>('idle');
  const [level, setLevel] = useState<number | null>(null);
  const [result, setResult] = useState<RecorderResult | null>(null);
  const sessionRef = useRef<MicSession | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const autoRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const procRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const aliveRef = useRef(true);
  const startingRef = useRef(false);
  const phraseRef = useRef(phraseId);
  phraseRef.current = phraseId;

  const clearTimers = () => {
    if (pollRef.current) clearInterval(pollRef.current);
    if (autoRef.current) clearTimeout(autoRef.current);
    if (procRef.current) clearTimeout(procRef.current);
    pollRef.current = autoRef.current = procRef.current = null;
  };

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      clearTimers();
      sessionRef.current?.cancel();
      sessionRef.current = null;
    };
  }, []);

  const stop = useCallback(async () => {
    const session = sessionRef.current;
    if (!session) return;
    sessionRef.current = null;
    clearTimers();
    setLevel(null);
    setState('processing');
    let res: RecorderResult;
    try {
      const r = await session.stop();
      if (r.peak < SILENCE_PEAK) {
        URL.revokeObjectURL?.(r.url);
        res = { silent: true };
      } else {
        const clipId = useClips.getState().add({ phraseId: phraseRef.current, url: r.url, durationMs: r.durationMs, day: today(), at: Date.now() });
        res = { silent: false, clipId };
      }
    } catch {
      if (aliveRef.current) setState('error');
      return;
    }
    if (!aliveRef.current) return;
    // Kurze Verarbeitungspause, danach liegt das Ergebnis vor.
    procRef.current = setTimeout(() => {
      procRef.current = null;
      if (!aliveRef.current) return;
      setState('idle');
      setResult(res);
    }, PROCESSING_MS);
  }, []);

  const start = useCallback(async () => {
    if (startingRef.current || sessionRef.current || procRef.current) return;
    startingRef.current = true;
    setResult(null);
    try {
      const session = await startMic();
      if (!aliveRef.current) {
        session.cancel();
        return;
      }
      sessionRef.current = session;
      setState('recording');
      pollRef.current = setInterval(() => setLevel(session.level()), POLL_MS);
      autoRef.current = setTimeout(() => void stop(), AUTO_STOP_MS);
    } catch (e) {
      if (!aliveRef.current) return;
      const name = (e as Error)?.name;
      setState(name === 'denied' ? 'denied' : name === 'unavailable' ? 'unavailable' : 'error');
    } finally {
      startingRef.current = false;
    }
  }, [stop]);

  return {
    state,
    level,
    result,
    start: () => void start(),
    stop: () => void stop(),
  };
}
