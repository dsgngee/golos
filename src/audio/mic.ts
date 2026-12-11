import { useProto } from '../store/proto';

export type MicError = 'denied' | 'unavailable' | 'failed';

/** Unterhalb dieses Spitzenpegels gilt die Aufnahme als Stille. */
export const SILENCE_PEAK = 0.04;

export interface MicSession {
  level(): number;
  stop(): Promise<{ url: string; durationMs: number; peak: number }>;
  cancel(): void;
}

function fail(name: MicError): Error {
  const e = new Error(name);
  e.name = name;
  return e;
}

function pickMime(): string | undefined {
  return ['audio/mp4', 'audio/webm'].find((m) => MediaRecorder.isTypeSupported?.(m));
}

type AudioCtxCtor = typeof AudioContext;

export async function startMic(): Promise<MicSession> {
  if (useProto.getState().micDenied) throw fail('denied');
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
    throw fail('unavailable');
  }
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (e) {
    throw fail((e as Error)?.name === 'NotAllowedError' ? 'denied' : 'unavailable');
  }

  const releaseStream = () => stream.getTracks().forEach((t) => t.stop());

  // Pegelmessung; fehlt der AudioContext oder läuft er nicht, bleibt level() bei 0 und peak wird auf 1 gesetzt.
  const Ctor: AudioCtxCtor | undefined =
    window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioCtxCtor }).webkitAudioContext;
  let ctx: AudioContext | null = null;
  let analyser: AnalyserNode | null = null;
  const closeCtx = () => {
    void ctx?.close?.().catch(() => {});
    ctx = null;
  };
  try {
    if (Ctor) {
      ctx = new Ctor();
      // Nach dem await liegt der Aufruf außerhalb der Nutzergeste; iOS lässt den Kontext sonst suspendiert.
      void ctx.resume?.()?.catch(() => {});
      analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      ctx.createMediaStreamSource(stream).connect(analyser);
    }
  } catch {
    closeCtx();
    analyser = null;
  }
  const buf = analyser ? new Float32Array(analyser.fftSize) : null;
  const level = (): number => {
    if (!analyser || !buf) return 0;
    analyser.getFloatTimeDomainData(buf);
    let sum = 0;
    for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
    return Math.min(1, Math.sqrt(sum / buf.length));
  };

  let recorder: MediaRecorder;
  try {
    const mime = pickMime();
    recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
  } catch {
    releaseStream();
    closeCtx();
    throw fail('unavailable');
  }
  const chunks: Blob[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };
  const startedAt = Date.now();
  let peak = 0;
  // Lief der Kontext während der Aufnahme je, ist der Pegel gemessen (resume() kann etwas nachlaufen).
  let ran = false;
  const poll = setInterval(() => {
    if (ctx?.state === 'running') ran = true;
    peak = Math.max(peak, level());
  }, 100);
  try {
    recorder.start();
  } catch {
    clearInterval(poll);
    releaseStream();
    closeCtx();
    throw fail('unavailable');
  }

  let finished = false;
  return {
    level,
    cancel() {
      if (finished) return;
      finished = true;
      clearInterval(poll);
      recorder.ondataavailable = null;
      try {
        if (recorder.state !== 'inactive') recorder.stop();
      } catch {
        /* schon beendet */
      }
      releaseStream();
      closeCtx();
    },
    stop() {
      if (finished) return Promise.reject(fail('failed'));
      finished = true;
      clearInterval(poll);
      return new Promise((resolve, reject) => {
        const cleanup = () => {
          releaseStream();
          closeCtx();
        };
        recorder.onstop = () => {
          peak = Math.max(peak, level());
          // Gemessen ist nur mit laufendem Kontext: Bleibt er nach resume() suspendiert (iOS außerhalb der Geste),
          // liefert der Analyser nur Nullen. Dann gilt wie ohne AudioContext peak = 1, statt jede Aufnahme still zu werten.
          const measured = analyser !== null && (ran || ctx?.state === 'running');
          const durationMs = Date.now() - startedAt;
          const forced = useProto.getState().recordError;
          cleanup();
          if (forced || chunks.length === 0) return reject(fail('failed'));
          const blob = new Blob(chunks, { type: recorder.mimeType || pickMime() });
          resolve({ url: URL.createObjectURL(blob), durationMs, peak: measured ? peak : 1 });
        };
        recorder.onerror = () => {
          cleanup();
          reject(fail('failed'));
        };
        try {
          if (recorder.state === 'inactive') recorder.onstop(new Event('stop'));
          else recorder.stop();
        } catch {
          cleanup();
          reject(fail('failed'));
        }
      });
    },
  };
}
