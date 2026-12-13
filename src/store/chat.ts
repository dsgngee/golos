import { create } from 'zustand';
import { chatAnyTopic, chatGreeting, DEFAULT_TOPIC, detectTopic, isRussian, topicById, type ChatLine } from '../data/chat';

/** So lange «tippt» der Partner, bevor seine Antwort erscheint. */
export const REPLY_MS = 900;

/** Hinweis unter einer eigenen Nachricht: Korrektur (Sprachnachricht) oder Übersetzung (russischer Text). */
export interface ChatFix {
  kind: 'slip' | 'translate';
  better: ChatLine;
  note?: string;
}

export type ChatMsg =
  | { id: number; from: 'partner'; kind: 'line'; line: ChatLine; topics?: boolean }
  | { id: number; from: 'partner'; kind: 'summary' }
  | { id: number; from: 'user'; kind: 'text'; text: string; fix?: ChatFix }
  | { id: number; from: 'user'; kind: 'voice'; hanzi: string; clipId?: string; durationMs: number; fix?: ChatFix };

interface ChatState {
  topicId: string | null;
  /** Index der Partnerfrage, auf die gerade geantwortet wird; −1 = Thema noch offen. */
  turn: number;
  messages: ChatMsg[];
  typing: boolean;
  ended: boolean;
  chooseTopic(id: string): void;
  sendText(text: string): void;
  sendVoice(v: { clipId?: string; durationMs: number }): void;
  end(): void;
  reset(): void;
}

let nextId = 1;
let timer: ReturnType<typeof setTimeout> | null = null;

const greeting = (): ChatMsg => ({ id: nextId++, from: 'partner', kind: 'line', line: chatGreeting, topics: true });

const clearTimer = () => {
  if (timer) clearTimeout(timer);
  timer = null;
};

export const useChat = create<ChatState>()((set, get) => {
  const push = (m: ChatMsg) => set({ messages: [...get().messages, m] });

  /** Der Partner antwortet nach einer kurzen Pause. */
  const reply = (fn: () => void) => {
    clearTimer();
    set({ typing: true });
    timer = setTimeout(() => {
      timer = null;
      set({ typing: false });
      fn();
    }, REPLY_MS);
  };

  const startTopic = (id: string) => {
    set({ topicId: id, turn: 0 });
    reply(() => push({ id: nextId++, from: 'partner', kind: 'line', line: topicById(id).turns[0].partner }));
  };

  /** Nach einer Antwort: nächste Frage oder Abschied mit Zusammenfassung. */
  const advance = () => {
    const { topicId, turn } = get();
    if (!topicId) return;
    const topic = topicById(topicId);
    const next = turn + 1;
    reply(() => {
      if (next < topic.turns.length) {
        set({ turn: next });
        push({ id: nextId++, from: 'partner', kind: 'line', line: topic.turns[next].partner });
      } else {
        push({ id: nextId++, from: 'partner', kind: 'line', line: topic.closing });
        push({ id: nextId++, from: 'partner', kind: 'summary' });
        set({ ended: true, turn: next });
      }
    });
  };

  const busy = () => get().typing || get().ended;

  return {
    topicId: null,
    turn: -1,
    messages: [greeting()],
    typing: false,
    ended: false,

    chooseTopic: (id) => {
      if (busy() || get().topicId) return;
      push({ id: nextId++, from: 'user', kind: 'text', text: topicById(id).title });
      startTopic(id);
    },

    sendText: (raw) => {
      const text = raw.trim();
      if (!text || busy()) return;
      const { topicId, turn } = get();
      if (!topicId) {
        push({ id: nextId++, from: 'user', kind: 'text', text });
        startTopic(detectTopic(text)?.id ?? DEFAULT_TOPIC);
        return;
      }
      const answer = topicById(topicId).turns[turn].answer;
      push({ id: nextId++, from: 'user', kind: 'text', text, fix: isRussian(text) ? { kind: 'translate', better: answer } : undefined });
      advance();
    },

    sendVoice: ({ clipId, durationMs }) => {
      if (busy()) return;
      const { topicId, turn } = get();
      if (!topicId) {
        push({ id: nextId++, from: 'user', kind: 'voice', hanzi: chatAnyTopic.hanzi, clipId, durationMs });
        startTopic(DEFAULT_TOPIC);
        return;
      }
      // Simulierte Erkennung: der typische Fehler dieses Zugs, sonst die passende Antwort.
      const step = topicById(topicId).turns[turn];
      const fix: ChatFix | undefined = step.slip ? { kind: 'slip', better: step.answer, note: step.slip.note } : undefined;
      push({ id: nextId++, from: 'user', kind: 'voice', hanzi: step.slip?.said ?? step.answer.hanzi, clipId, durationMs, fix });
      advance();
    },

    end: () => {
      if (get().ended || !get().topicId) return;
      clearTimer();
      set({ typing: false, ended: true });
      push({ id: nextId++, from: 'partner', kind: 'summary' });
    },

    reset: () => {
      clearTimer();
      set({ topicId: null, turn: -1, messages: [greeting()], typing: false, ended: false });
    },
  };
});

/** Antwortvorschlag für den aktuellen Zug (Hinweis-Knopf); vor der Themenwahl und nach dem Ende `null`. */
export function currentAnswer(s: Pick<ChatState, 'topicId' | 'turn' | 'ended'>): ChatLine | null {
  if (!s.topicId || s.ended) return null;
  return topicById(s.topicId).turns[s.turn]?.answer ?? null;
}

/** Korrekturen des Gesprächs für die Zusammenfassung, ohne Dubletten. */
export function chatFixes(messages: ChatMsg[]): ChatFix[] {
  const seen = new Set<string>();
  const out: ChatFix[] = [];
  for (const m of messages) {
    if (m.from !== 'user' || !m.fix || seen.has(m.fix.better.hanzi)) continue;
    seen.add(m.fix.better.hanzi);
    out.push(m.fix);
  }
  return out;
}
