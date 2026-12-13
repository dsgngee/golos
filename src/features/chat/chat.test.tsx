import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { MainShell } from '../../app/MainShell';
import { useNav } from '../../app/navigation';
import { runScenario } from '../../app/scenarios';
import { topicById } from '../../data/chat';
import { REPLY_MS, useChat } from '../../store/chat';
import { useProto } from '../../store/proto';

const speech = vi.hoisted(() => ({ speak: vi.fn(async () => ({ silent: false })), cancelSpeech: vi.fn() }));
const mic = vi.hoisted(() => ({ startMic: vi.fn() }));
vi.mock('../../audio/speech', () => ({ speak: speech.speak, cancelSpeech: speech.cancelSpeech }));
vi.mock('../../audio/mic', () => ({ startMic: mic.startMic, SILENCE_PEAK: 0.04 }));
vi.mock('../../audio/playClip', () => ({ playClip: vi.fn(async () => {}) }));

beforeEach(() => {
  runScenario('ready');
  speech.speak.mockClear();
  mic.startMic.mockReset();
});
afterEach(() => vi.useRealTimers());

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const openChat = () => {
  useNav.getState().switchTab('chat');
  return render(<MainShell />);
};
const log = () => within(screen.getByRole('log'));

test('the dock has «Разговор» instead of «Профиль»', () => {
  render(<MainShell />);
  const tabs = screen.getAllByRole('tab').map((el) => el.textContent);
  expect(tabs).toEqual(['Сегодня', 'Курс', 'Разговор', 'Прогресс']);
});

test('inside the chat the dock is gone; the cross returns to where you came from', () => {
  useNav.getState().switchTab('course');
  render(<MainShell />);
  fireEvent.click(screen.getByRole('tab', { name: 'Разговор' }));
  expect(screen.queryByRole('tablist')).toBeNull();
  expect(screen.queryByRole('button', { name: /Новый разговор/ })).toBeNull();
  click('Закрыть разговор');
  expect(useNav.getState().tab).toBe('course');
  expect(screen.getByRole('tablist')).toBeInTheDocument();
});

test('the gear on «Сегодня» opens the profile with a way back', () => {
  render(<MainShell />);
  expect(screen.queryByText(/дек|янв|ноя/)).toBeNull();
  click('Профиль и настройки');
  expect(screen.getByRole('heading', { name: 'Профиль', level: 1 })).toBeInTheDocument();
  click('Назад');
  expect(useNav.getState().stacks.today.at(-1)?.name).toBe('today.home');
});

test('the chat opens directly with the greeting, topics in the chat, and the partner speaks', () => {
  openChat();
  expect(log().getByText('你好！我是小林。今天想聊什么？')).toBeInTheDocument();
  expect(screen.getByRole('group', { name: 'Темы для разговора' })).toBeInTheDocument();
  expect(speech.speak).toHaveBeenCalledWith('你好！我是小林。今天想聊什么？', expect.objectContaining({ voice: 'partner' }));
  // Übersetzung erst auf Tipp
  expect(log().queryByText('Привет! Я Сяо Линь. О чём сегодня поговорим?')).toBeNull();
  click('Перевод');
  expect(log().getByText('Привет! Я Сяо Линь. О чём сегодня поговорим?')).toBeInTheDocument();
});

test('tapping a topic starts the conversation; hint, slower and finish work', () => {
  vi.useFakeTimers();
  openChat();
  click('Аренда квартиры');
  expect(screen.getByRole('status', { name: 'Сяо Линь печатает…' })).toBeInTheDocument();
  act(() => vi.advanceTimersByTime(REPLY_MS + 10));
  const rent = topicById('rent');
  expect(log().getByText(rent.turns[0].partner.hanzi)).toBeInTheDocument();
  expect(screen.queryByRole('group', { name: 'Темы для разговора' })).toBeNull();

  click('Подсказка');
  const sheet = within(screen.getByRole('dialog'));
  expect(sheet.getByText(rent.turns[0].answer.hanzi)).toBeInTheDocument();
  fireEvent.click(sheet.getByRole('button', { name: /Послушать/ }));
  expect(speech.speak).toHaveBeenLastCalledWith(rent.turns[0].answer.hanzi, expect.objectContaining({ voice: 'clone' }));

  speech.speak.mockClear();
  click('Помедленнее');
  expect(speech.speak).toHaveBeenCalledWith(rent.turns[0].partner.hanzi, expect.objectContaining({ rate: 'slow' }));

  click('Закончить');
  const summary = within(screen.getByRole('region', { name: 'Разговор окончен' }));
  expect(summary.getByText('押金')).toBeTruthy();
  expect(screen.getByLabelText('Сообщение')).toHaveAttribute('placeholder', 'Например: новый разговор');
  fireEvent.click(summary.getByRole('button', { name: 'Начать новый разговор' }));
  expect(log().getByText('Новый разговор')).toBeInTheDocument();
  act(() => vi.advanceTimersByTime(REPLY_MS + 10));
  // Neues Gespräch im selben Verlauf: alte Zusammenfassung bleibt, Themen erscheinen wieder.
  expect(screen.getByRole('region', { name: 'Разговор окончен' })).toBeInTheDocument();
  expect(log().getByText('好啊！我们聊点儿别的吧。你想聊什么？')).toBeInTheDocument();
  expect(screen.getAllByRole('group', { name: 'Темы для разговора' })).toHaveLength(1);
  expect(screen.queryByRole('button', { name: 'Начать новый разговор' })).toBeNull();
});

test('typing «новый разговор» mid-conversation starts over in the same chat', () => {
  vi.useFakeTimers();
  openChat();
  click('Такси');
  act(() => vi.advanceTimersByTime(REPLY_MS + 10));
  fireEvent.change(screen.getByLabelText('Сообщение'), { target: { value: 'Хочу новый разговор' } });
  click('Отправить');
  act(() => vi.advanceTimersByTime(REPLY_MS + 10));
  expect(useChat.getState()).toMatchObject({ topicId: null, turn: -1 });
  click('В кафе');
  act(() => vi.advanceTimersByTime(REPLY_MS + 10));
  expect(log().getByText(topicById('cafe').turns[0].partner.hanzi)).toBeInTheDocument();
});

test('typing russian text sends a text message with «По-китайски»', () => {
  vi.useFakeTimers();
  openChat();
  fireEvent.change(screen.getByLabelText('Сообщение'), { target: { value: 'хочу снять квартиру' } });
  click('Отправить');
  act(() => vi.advanceTimersByTime(REPLY_MS + 10));
  expect(useChat.getState().topicId).toBe('rent');
  fireEvent.change(screen.getByLabelText('Сообщение'), { target: { value: 'Небольшую, рядом с метро' } });
  click('Отправить');
  expect(log().getByText('Небольшую, рядом с метро')).toBeInTheDocument();
  click(/По-китайски/);
  expect(within(screen.getByRole('dialog')).getByText(topicById('rent').turns[0].answer.hanzi)).toBeInTheDocument();
});

test('voice message: recording goes out with a correction chip', async () => {
  vi.useFakeTimers();
  mic.startMic.mockResolvedValue({ level: () => 0.2, stop: vi.fn(async () => ({ url: 'blob:chat-1', durationMs: 3000, peak: 0.5 })), cancel: vi.fn() });
  useChat.getState().chooseTopic('rent');
  act(() => vi.advanceTimersByTime(REPLY_MS + 10));
  openChat();
  await act(async () => click('Записать голосовое сообщение'));
  expect(screen.getByText(/Запись…/)).toBeInTheDocument();
  await act(async () => click('Остановить и отправить'));
  await act(async () => vi.advanceTimersByTime(700));
  expect(log().getByText('我想租一个小房子，地铁近。')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Поправка/ })).toBeInTheDocument();
});

test('silence is not sent, and a blocked microphone offers the prototype shortcut', async () => {
  vi.useFakeTimers();
  useChat.getState().chooseTopic('cafe');
  act(() => vi.advanceTimersByTime(REPLY_MS + 10));
  useProto.setState({ micDenied: true });
  mic.startMic.mockRejectedValue(Object.assign(new Error('denied'), { name: 'denied' }));
  openChat();
  await act(async () => click('Записать голосовое сообщение'));
  const n = useChat.getState().messages.length;
  click('Ответить без микрофона');
  expect(useChat.getState().messages).toHaveLength(n + 1);
});
