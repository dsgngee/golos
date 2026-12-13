import { top } from '../test/helpers';
import { TABS, useNav } from './navigation';

beforeEach(() => useNav.getState().reset());

test('tabs are today, course, chat, progress (profile is reached from «Сегодня»)', () => {
  expect(TABS).toEqual(['today', 'course', 'chat', 'progress']);
});

test('push/pop and pop at root is no-op', () => {
  const n = useNav.getState();
  n.push({ name: 'course.lessons' });
  expect(top('today')).toBe('course.lessons');
  n.pop();
  n.pop();
  expect(top('today')).toBe('today.home');
});

test('switching to the active tab pops to root', () => {
  const n = useNav.getState();
  n.push({ name: 'course.lessons' });
  n.switchTab('today');
  expect(top('today')).toBe('today.home');
});

test('stacks are kept per tab', () => {
  const n = useNav.getState();
  n.push({ name: 'course.lessons' });
  n.switchTab('course');
  expect(useNav.getState().tab).toBe('course');
  n.switchTab('today');
  expect(top('today')).toBe('course.lessons');
});

test('push goes to the active tab and popToRoot targets a given tab', () => {
  const n = useNav.getState();
  n.switchTab('course');
  n.push({ name: 'course.lessons' });
  n.push({ name: 'course.scenario' });
  n.switchTab('today');
  n.popToRoot('course');
  expect(top('course')).toBe('course.home');
});

test('back returns to the previous tab', () => {
  const n = useNav.getState();
  n.switchTab('progress');
  n.switchTab('chat');
  useNav.getState().back();
  expect(useNav.getState().tab).toBe('progress');
});

test('reset restores all roots and the start tab', () => {
  const n = useNav.getState();
  n.push({ name: 'course.lessons' });
  n.switchTab('chat');
  n.reset();
  expect(useNav.getState().tab).toBe('today');
  expect(useNav.getState().stacks.today[0].name).toBe('today.home');
  expect(top('today')).toBe('today.home');
});
