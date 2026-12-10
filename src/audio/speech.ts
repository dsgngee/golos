import { hanziCount } from '../i18n/pinyin';

export type SpeakVoice = 'clone' | 'sample' | 'partner';

type Result = { silent: boolean };

/** Geschätzte Sprechdauer in ms, auch für die stumme Wiedergabe. */
export function estimateMs(text: string): number {
  return 400 + 300 * hanziCount(text);
}

function getSynth(): SpeechSynthesis | null {
  if (typeof window === 'undefined') return null;
  return window.speechSynthesis ?? null;
}

function chineseVoices(synth: SpeechSynthesis): SpeechSynthesisVoice[] {
  const all = synth.getVoices();
  const cn = all.filter((v) => v.lang.startsWith('zh-CN'));
  const zh = all.filter((v) => v.lang.startsWith('zh') && !v.lang.startsWith('zh-CN'));
  return [...cn, ...zh];
}

export function hasChineseVoice(): boolean {
  const synth = getSynth();
  return !!synth && chineseVoices(synth).length > 0;
}

/** Wartet einmal auf `voiceschanged` (iOS lädt Stimmen verzögert), höchstens 1500 ms. */
function waitForVoices(synth: SpeechSynthesis): Promise<void> {
  if (synth.getVoices().length > 0) return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer);
      synth.removeEventListener('voiceschanged', done);
      resolve();
    };
    const timer = setTimeout(done, 1500);
    synth.addEventListener('voiceschanged', done);
  });
}

let pending: { finish: () => void } | null = null;

/** Bricht die Wiedergabe ab und löst ein offenes `speak` sofort auf. */
export function cancelSpeech(): void {
  getSynth()?.cancel();
  pending?.finish();
}

/** Löst immer auf. `silent` heißt: es war nichts zu hören, nur die Dauer wurde simuliert. */
export async function speak(text: string, opts: { voice: SpeakVoice; rate: 'slow' | 'normal' }): Promise<Result> {
  cancelSpeech();
  const synth = getSynth();
  let cancelled = false;
  let silent = true;
  let resolveFn: (r: Result) => void = () => {};
  const timers: ReturnType<typeof setTimeout>[] = [];
  const promise = new Promise<Result>((r) => (resolveFn = r));
  const entry = {
    finish: () => {
      if (pending === entry) pending = null;
      cancelled = true;
      timers.forEach(clearTimeout);
      resolveFn({ silent });
    },
  };
  pending = entry;

  const ms = estimateMs(text);
  const fallback = () => {
    silent = true;
    timers.push(setTimeout(entry.finish, ms));
  };

  if (!synth || typeof SpeechSynthesisUtterance === 'undefined') {
    fallback();
    return promise;
  }
  await waitForVoices(synth);
  if (cancelled) return promise;

  const voices = chineseVoices(synth);
  if (voices.length === 0) {
    fallback();
    return promise;
  }
  const partnerVoice = opts.voice === 'partner' && voices.length > 1;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'zh-CN';
  u.voice = partnerVoice ? voices[1] : voices[0];
  u.rate = opts.rate === 'slow' ? 0.75 : 1;
  u.pitch = opts.voice === 'partner' && !partnerVoice ? 1.25 : 1;
  u.onend = entry.finish;
  u.onerror = entry.finish;
  silent = false;
  // Sicherheitsnetz, falls onend nie kommt
  timers.push(setTimeout(entry.finish, ms * 2 + 2000));
  synth.speak(u);
  return promise;
}
