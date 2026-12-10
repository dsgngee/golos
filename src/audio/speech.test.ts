import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cancelSpeech, estimateMs, hasChineseVoice, speak } from './speech';

class FakeUtterance {
  text: string;
  lang = '';
  voice: unknown = null;
  rate = 1;
  pitch = 1;
  onend: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(text: string) {
    this.text = text;
  }
}

function mockSynth(voices: { lang: string; name: string }[]) {
  const spoken: FakeUtterance[] = [];
  const synth = {
    getVoices: () => voices,
    speak: vi.fn((u: FakeUtterance) => spoken.push(u)),
    cancel: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true, writable: true });
  vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
  return { synth, spoken };
}

describe('speech', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    // @ts-expect-error Test-Aufräumen
    delete window.speechSynthesis;
  });

  it('estimateMs = 400 + 300 je Hanzi', () => {
    expect(estimateMs('你好')).toBe(1000);
    expect(estimateMs('abc')).toBe(400);
  });

  it('ohne speechSynthesis läuft die Wiedergabe stumm mit simulierter Dauer', async () => {
    expect(hasChineseVoice()).toBe(false);
    let result: { silent: boolean } | null = null;
    void speak('你好', { voice: 'sample', rate: 'normal' }).then((r) => (result = r));
    await vi.advanceTimersByTimeAsync(999);
    expect(result).toBeNull();
    await vi.advanceTimersByTimeAsync(1);
    expect(result).toEqual({ silent: true });
  });

  it('löst auch auf, wenn onend nie kommt (Sicherheitsnetz)', async () => {
    mockSynth([{ lang: 'zh-CN', name: 'A' }]);
    let result: { silent: boolean } | null = null;
    void speak('你好', { voice: 'sample', rate: 'slow' }).then((r) => (result = r));
    await vi.advanceTimersByTimeAsync(1000 * 2 + 2000 - 1);
    expect(result).toBeNull();
    await vi.advanceTimersByTimeAsync(1);
    expect(result).toEqual({ silent: false });
  });

  it('partner mit nur einer Stimme nutzt pitch 1.25, slow rate 0.75', async () => {
    const { spoken } = mockSynth([{ lang: 'zh-CN', name: 'A' }]);
    void speak('你好', { voice: 'partner', rate: 'slow' });
    await vi.advanceTimersByTimeAsync(0);
    expect(spoken).toHaveLength(1);
    expect(spoken[0].pitch).toBe(1.25);
    expect(spoken[0].rate).toBe(0.75);
    expect(spoken[0].lang).toBe('zh-CN');
  });

  it('partner nimmt eine zweite Stimme, falls vorhanden', async () => {
    const { spoken } = mockSynth([
      { lang: 'zh-CN', name: 'A' },
      { lang: 'zh-TW', name: 'B' },
    ]);
    void speak('你好', { voice: 'partner', rate: 'normal' });
    await vi.advanceTimersByTimeAsync(0);
    expect((spoken[0].voice as { name: string }).name).toBe('B');
    expect(spoken[0].pitch).toBe(1);
  });

  it('cancelSpeech löst offenes speak sofort auf', async () => {
    const { synth } = mockSynth([{ lang: 'zh-CN', name: 'A' }]);
    let result: { silent: boolean } | null = null;
    void speak('你好', { voice: 'clone', rate: 'normal' }).then((r) => (result = r));
    await vi.advanceTimersByTimeAsync(0);
    cancelSpeech();
    await vi.advanceTimersByTimeAsync(0);
    expect(synth.cancel).toHaveBeenCalled();
    expect(result).toEqual({ silent: false });
  });

  it('ohne chinesische Stimme und ohne voiceschanged: stumm nach höchstens 1500 ms plus Dauer', async () => {
    mockSynth([{ lang: 'en-US', name: 'E' }]);
    let result: { silent: boolean } | null = null;
    void speak('你好', { voice: 'sample', rate: 'normal' }).then((r) => (result = r));
    await vi.advanceTimersByTimeAsync(1500 + 1000);
    expect(result).toEqual({ silent: true });
  });
});
