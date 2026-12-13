import { create } from 'zustand';
import {
  chatAgain,
  chatAnyTopic,
  chatGreeting,
  chatRestartSaid,
  DEFAULT_TOPIC,
  detectTopic,
  isRestart,
  isRussian,
  topicById,
  type ChatLine,
} from '../data/chat';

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
  | { id: number; from: 'partner'; kind: 'summary'; topicId: string; replies: number; fixes: ChatFix[] }
  | { id: number; from: 'user'; kind: 'text'; text: string; fix?: ChatFix }
  | { id: number; from: 'user'; kind: 'voice'; hanzi: string; clipId?: string; durationMs: number; fix?: ChatFix };

interface ChatState {
  topicId: string | null;
  /** Index der Partnerfrage, auf die gerade geantwortet wird; −1 = Thema noch offen. */
  turn: number;
  messages: ChatMsg[];
  /** Index in `messages`, ab dem das laufende Gespräch zählt (für die Zusammenfassung). */
  since: number;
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

  /** Ein neues Gespräch beginnt mit der gerade gesendeten Nachricht. */
  const beginAt = () => set({ since: get().messages.length - 1, ended: false });

  const startTopic = (id: string) => {
    set({ topicId: id, turn: 0, ended: false });
    reply(() => push({ id: nextId++, from: 'partner', kind: 'line', line: topicById(id).turns[0].partner }));
  };

  /** Neues Gespräch im selben Chat: Der Partner fragt wieder nach dem Thema, der Verlauf bleibt. */
  const restart = () => {
    set({ topicId: null, turn: -1, ended: false });
    reply(() => push({ id: nextId++, from: 'partner', kind: 'line', line: chatAgain, topics: true }));
  };

  const summary = (): ChatMsg => {
    const { messages, since, topicId } = get();
    const part = messages.slice(since);
    // Die Themenwahl zählt nicht als Replik.
    const replies = Math.max(0, part.filter((m) => m.from === 'user').length - 1);
    return { id: nextId++, from: 'partner', kind: 'summary', topicId: topicId ?? DEFAULT_TOPIC, replies, fixes: chatFixes(part) };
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
        push(summary());
        set({ ended: true, turn: next });
      }
    });
  };

  return {
    topicId: null,
    turn: -1,
    messages: [greeting()],
    since: 0,
    typing: false,
    ended: false,

    chooseTopic: (id) => {
      if (get().typing || get().topicId) return;
      push({ id: nextId++, from: 'user', kind: 'text', text: topicById(id).title });
      beginAt();
      startTopic(id);
    },

    sendText: (raw) => {
      const text = raw.trim();
      if (!text || get().typing) return;
      const { topicId, turn, ended } = get();
      push({ id: nextId++, from: 'user', kind: 'text', text });
      // Neues Gespräch: ausdrücklich gewünscht, oder nach dem Ende ein neues Thema genannt.
      if (isRestart(text)) return restart();
      if (!topicId || ended) {
        const topic = detectTopic(text);
        if (ended && !topic) return restart();
        beginAt();
        return startTopic(topic?.id ?? DEFAULT_TOPIC);
      }
      const answer = topicById(topicId).turns[turn].answer;
      if (isRussian(text)) {
        const msgs = get().messages;
        const last = msgs[msgs.length - 1];
        if (last.from === 'user' && last.kind === 'text') {
          set({ messages: [...msgs.slice(0, -1), { ...last, fix: { kind: 'translate', better: answer } }] });
        }
      }
      advance();
    },

    sendVoice: ({ clipId, durationMs }) => {
      if (get().typing) return;
      const { topicId, turn, ended } = get();
      // Nach dem Ende versteht der Prototyp jede Sprachnachricht als «давайте о другом».
      if (ended) {
        push({ id: nextId++, from: 'user', kind: 'voice', hanzi: chatRestartSaid.hanzi, clipId, durationMs });
        return restart();
      }
      if (!topicId) {
        push({ id: nextId++, from: 'user', kind: 'voice', hanzi: chatAnyTopic.hanzi, clipId, durationMs });
        beginAt();
        return startTopic(DEFAULT_TOPIC);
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
      set({ typing: false });
      push(summary());
      set({ ended: true });
    },

    reset: () => {
      clearTimer();
      set({ topicId: null, turn: -1, messages: [greeting()], since: 0, typing: false, ended: false });
    },
  };
});

/** Antwortvorschlag für den aktuellen Zug (Hinweis-Knopf); vor der Themenwahl und nach dem Ende `null`. */
export function currentAnswer(s: Pick<ChatState, 'topicId' | 'turn' | 'ended'>): ChatLine | null {
  if (!s.topicId || s.ended) return null;
  return topicById(s.topicId).turns[s.turn]?.answer ?? null;
}

/** Korrekturen eines Gesprächs für die Zusammenfassung, ohne Dubletten. */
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
