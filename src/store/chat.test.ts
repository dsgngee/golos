import { chatTopics, detectTopic, isRestart, topicById } from '../data/chat';
import { chatFixes, currentAnswer, REPLY_MS, useChat } from './chat';

beforeEach(() => {
  vi.useFakeTimers();
  useChat.getState().reset();
});
afterEach(() => vi.useRealTimers());

const lines = () => useChat.getState().messages.filter((m) => m.from === 'partner' && m.kind === 'line');
const reply = () => vi.advanceTimersByTime(REPLY_MS + 10);

test('starts with the greeting that offers topics', () => {
  const [first] = useChat.getState().messages;
  expect(first).toMatchObject({ from: 'partner', kind: 'line', topics: true });
  expect(useChat.getState().topicId).toBeNull();
  expect(currentAnswer(useChat.getState())).toBeNull();
});

test('choosing a topic: user message, typing, then the first question', () => {
  useChat.getState().chooseTopic('rent');
  expect(useChat.getState().messages.at(-1)).toMatchObject({ from: 'user', kind: 'text', text: 'Аренда квартиры' });
  expect(useChat.getState().typing).toBe(true);
  reply();
  expect(useChat.getState().typing).toBe(false);
  expect(lines().at(-1)).toMatchObject({ line: topicById('rent').turns[0].partner });
  expect(currentAnswer(useChat.getState())).toEqual(topicById('rent').turns[0].answer);
});

test('a typed topic is detected, unknown text falls back to getting acquainted', () => {
  expect(detectTopic('хочу снять квартиру')?.id).toBe('rent');
  expect(detectTopic('我想喝咖啡')?.id).toBe('cafe');
  expect(detectTopic('что-нибудь')).toBeNull();
  useChat.getState().sendText('что-нибудь');
  reply();
  expect(useChat.getState().topicId).toBe('intro');
});

test('voice answer uses the typical slip of the turn and carries a correction', () => {
  useChat.getState().chooseTopic('rent');
  reply();
  useChat.getState().sendVoice({ clipId: 'c1', durationMs: 3200 });
  const msg = useChat.getState().messages.at(-1);
  expect(msg).toMatchObject({ from: 'user', kind: 'voice', hanzi: '我想租一个小房子，地铁近。', clipId: 'c1' });
  expect(msg?.from === 'user' && msg.fix?.kind).toBe('slip');
});

test('russian text gets the chinese answer as a hint, chinese text does not', () => {
  useChat.getState().chooseTopic('cafe');
  reply();
  useChat.getState().sendText('Мне кофе');
  const ru = useChat.getState().messages.at(-1);
  expect(ru?.from === 'user' && ru.fix).toMatchObject({ kind: 'translate', better: topicById('cafe').turns[0].answer });
  reply();
  useChat.getState().sendText('热的');
  const zh = useChat.getState().messages.at(-1);
  expect(zh?.from === 'user' && zh.fix).toBeUndefined();
});

test('restart: by command at any time, by naming a topic or speaking after the end; summaries stay', () => {
  expect(isRestart('Давай новый разговор')).toBe(true);
  expect(isRestart('сменить тему')).toBe(true);
  expect(isRestart('换个话题')).toBe(true);
  expect(isRestart('Небольшую квартиру')).toBe(false);

  useChat.getState().chooseTopic('taxi');
  reply();
  useChat.getState().end();
  const summary = useChat.getState().messages.at(-1);
  expect(summary).toMatchObject({ kind: 'summary', topicId: 'taxi', replies: 0 });
  // Nach dem Ende ein Thema nennen: Gespräch beginnt sofort.
  useChat.getState().sendText('давай про кафе');
  reply();
  expect(useChat.getState()).toMatchObject({ topicId: 'cafe', turn: 0, ended: false });
  useChat.getState().end();
  // Sprachnachricht nach dem Ende: neues Gespräch mit Themenfrage.
  useChat.getState().sendVoice({ durationMs: 1500 });
  reply();
  expect(lines().at(-1)).toMatchObject({ topics: true });
  expect(useChat.getState().messages.filter((m) => m.kind === 'summary')).toHaveLength(2);
});

test('after the last answer the partner says goodbye and the summary follows', () => {
  const topic = chatTopics[0];
  useChat.getState().chooseTopic(topic.id);
  reply();
  for (let i = 0; i < topic.turns.length; i++) {
    useChat.getState().sendVoice({ durationMs: 2000 });
    reply();
  }
  const s = useChat.getState();
  expect(s.ended).toBe(true);
  expect(s.messages.at(-2)).toMatchObject({ kind: 'line', line: topic.closing });
  expect(s.messages.at(-1)).toMatchObject({ kind: 'summary' });
  expect(chatFixes(s.messages)).toHaveLength(1);
  expect(s.messages.at(-1)).toMatchObject({ replies: topic.turns.length, fixes: chatFixes(s.messages) });
});

test('nothing is accepted while the partner is typing; end and reset', () => {
  useChat.getState().chooseTopic('taxi');
  useChat.getState().sendText('ещё');
  expect(useChat.getState().messages).toHaveLength(2);
  reply();
  useChat.getState().end();
  expect(useChat.getState()).toMatchObject({ ended: true });
  expect(useChat.getState().messages.at(-1)).toMatchObject({ kind: 'summary' });
  useChat.getState().reset();
  expect(useChat.getState()).toMatchObject({ ended: false, topicId: null, turn: -1 });
  expect(useChat.getState().messages).toHaveLength(1);
});
