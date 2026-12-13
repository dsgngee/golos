import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, expect, test } from 'vitest';
import { useNav } from '../../app/navigation';
import { runScenario } from '../../app/scenarios';
import { useFlow } from '../../store/flow';
import { useMaterials } from '../../store/materials';
import { useProto } from '../../store/proto';
import { useStudy } from '../../store/study';
import { useUi } from '../../store/ui';
import { CourseHome } from './CourseHome';
import { LessonsScreen } from './LessonsScreen';
import { MaterialScreen } from './MaterialScreen';
import { ScenarioScreen } from './ScenarioScreen';

beforeEach(() => {
  runScenario('reset');
  runScenario('ready');
});

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

test('home shows «Урок 4 из 12» with the current lesson title', () => {
  render(<CourseHome />);
  expect(screen.getByText('Урок 4 из 12')).toBeInTheDocument();
  expect(screen.getByText('Деньги и банк')).toBeInTheDocument();
});

test('home: situations and HSK levels are separate sections with counts', () => {
  render(<CourseHome />);
  const sit = within(screen.getByRole('region', { name: 'Сценарии' }));
  expect(sit.getByRole('heading', { name: 'Сценарии · 4' })).toBeInTheDocument();
  expect(sit.queryByText(/HSK/)).toBeNull();
  const lvl = within(screen.getByRole('region', { name: 'Уровни HSK' }));
  expect(lvl.getByRole('heading', { name: 'Уровни HSK · 3' })).toBeInTheDocument();
  expect(lvl.getAllByRole('button')).toHaveLength(2);
});

test('home: scenarios without phrases are not tappable and carry «Скоро» instead of a long sentence', () => {
  render(<CourseHome />);
  const sit = within(screen.getByRole('region', { name: 'Сценарии' }));
  expect(sit.getAllByRole('button')).toHaveLength(2);
  expect(sit.queryByRole('button', { name: /У врача/ })).toBeNull();
  expect(sit.getByText('У врача')).toBeInTheDocument();
  expect(sit.getAllByText('Скоро')).toHaveLength(2);
  expect(screen.queryByText('Фразы для этого сценария готовятся')).toBeNull();
});

test('home: rows show learned of total, read out as «выучено n из m»', () => {
  act(() => useStudy.setState({ learned: ['bank-card', 'bank-account'] }));
  render(<CourseHome />);
  const bank = within(screen.getByRole('region', { name: 'Сценарии' })).getByRole('button', { name: /В банке/ });
  expect(bank).toHaveTextContent('2/6');
  expect(bank).toHaveAccessibleName(/выучено 2 из 6/);
});

test('home: tapping a scenario pushes course.scenario with the id', () => {
  render(<CourseHome />);
  fireEvent.click(within(screen.getByRole('region', { name: 'Сценарии' })).getByRole('button', { name: /В банке/ }));
  const stack = useNav.getState().stacks[useNav.getState().tab];
  expect(stack[stack.length - 1]).toEqual({ name: 'course.scenario', params: { id: 'bank' } });
});

test('home: new materials show up with a phrase count', () => {
  render(<CourseHome />);
  const mats = () => within(screen.getByRole('region', { name: 'Свои материалы' }));
  expect(mats().getByText('6 фраз')).toBeInTheDocument();
  act(() => useMaterials.getState().add({ id: 'm-x', title: 'Мой текст', lang: 'zh', phraseIds: ['bank-card'] }));
  expect(mats().getByText('Мой текст')).toBeInTheDocument();
  expect(mats().getByText('1 фраза')).toBeInTheDocument();
});

test('home: dialog row opens the dialog flow', () => {
  render(<CourseHome />);
  click(/Диалог.*В банке|В банке.*Диалог/);
  expect(useFlow.getState().flow).toEqual({ kind: 'dialog', id: 'bank' });
});

test('home: the «Свой текст» pill next to the title opens «Добавить материал»; no button below the materials', () => {
  render(<CourseHome />);
  const title = screen.getByRole('heading', { level: 1, name: 'Курс' });
  const plus = screen.getByRole('button', { name: 'Добавить свой текст' });
  expect(plus).toHaveTextContent('Свой текст');
  expect(title.parentElement).toContainElement(plus);
  const mats = within(screen.getByRole('region', { name: 'Свои материалы' }));
  expect(mats.queryByRole('button', { name: /Добавить/ })).toBeNull();
  fireEvent.click(plus);
  expect(useFlow.getState().flow).toEqual({ kind: 'addMaterial' });
});

test('offline: dialog row and the «Свой текст» pill are disabled with a visible reason', () => {
  act(() => useProto.getState().setForced('offline', true));
  render(<CourseHome />);
  expect(screen.getByRole('button', { name: /Диалог.*В банке|В банке.*Диалог/ })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Добавить свой текст' })).toBeDisabled();
  expect(screen.getByText('Диалог · Нет сети')).toBeInTheDocument();
  expect(screen.getByText('Нет сети')).toBeInTheDocument();
});

test('scenario bank: Russian list only, no hanzi', () => {
  const { container } = render(<ScenarioScreen params={{ id: 'bank' }} />);
  expect(screen.getByText('Я хочу оформить банковскую карту.')).toBeInTheDocument();
  expect(container.textContent).not.toContain('银行');
  expect(container.textContent).not.toMatch(/[\u4e00-\u9fff]/);
  expect(container.textContent).not.toMatch(/[āáǎàēéěèīíǐìōóǒòūúǔùǖǚ]/);
});

test('scenario bank: «Начать сессию» opens a scenario session, «Диалог» is offered', () => {
  render(<ScenarioScreen params={{ id: 'bank' }} />);
  expect(screen.getByRole('button', { name: 'Диалог' })).toBeEnabled();
  click('Начать сессию');
  const f = useFlow.getState().flow;
  expect(f).toMatchObject({ kind: 'session', source: { type: 'scenario', id: 'bank' } });
});

test('scenario doctor: empty state, no start buttons', () => {
  render(<ScenarioScreen params={{ id: 'doctor' }} />);
  expect(screen.getByText('Фразы для этого сценария готовятся')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Начать сессию' })).toBeNull();
});

test('scenario: unknown id shows an empty state', () => {
  render(<ScenarioScreen params={{ id: 'nope' }} />);
  expect(screen.queryByRole('button', { name: 'Начать сессию' })).toBeNull();
  expect(screen.getByRole('heading', { level: 2 })).toBeInTheDocument();
});

test('scenario offline: dialog button disabled with a reason', () => {
  act(() => useProto.getState().setForced('offline', true));
  render(<ScenarioScreen params={{ id: 'bank' }} />);
  expect(screen.getByRole('button', { name: /Диалог/ })).toBeDisabled();
  expect(screen.getByText('Нет сети')).toBeInTheDocument();
});

test('lessons: 12 rows, done / current / locked states', () => {
  render(<LessonsScreen />);
  const rows = screen.getAllByTestId('lesson-row');
  expect(rows).toHaveLength(12);
  expect(rows[0]).toHaveTextContent('Выполнено');
  expect(rows[3]).toHaveTextContent('Текущий');
  expect(rows[4]).toHaveTextContent('Закрыт');
  expect(rows[0]).toHaveAttribute('data-status', 'done');
  expect(rows[3]).toHaveAttribute('data-status', 'current');
  expect(rows[8]).toHaveAttribute('data-status', 'locked');
});

test('lessons: «Начать» on a lesson with phrases starts a lesson session; locked rows only hint', () => {
  render(<LessonsScreen />);
  const rows = screen.getAllByTestId('lesson-row');
  fireEvent.click(rows[3].querySelector('button[data-start]')!);
  expect(useFlow.getState().flow).toMatchObject({ kind: 'session', source: { type: 'lesson', index: 3 } });
  useFlow.getState().close();
  // Gesperrte Lektion: Hinweis, kein Start.
  fireEvent.click(screen.getAllByTestId('lesson-row')[4].querySelector('button[data-main]')!);
  expect(useFlow.getState().flow).toBeNull();
  expect(screen.getByText(/Сначала пройдите/)).toBeInTheDocument();
  expect(useStudy.getState().lessonIndex).toBe(3);
  expect(useUi.getState().banner).toBeNull();
});

test('lessons: lessons without phrases have no start button', () => {
  render(<LessonsScreen />);
  const rows = screen.getAllByTestId('lesson-row');
  expect(rows[11].querySelector('button[data-start]')).toBeNull();
});

test('material: title, Russian phrases, session start', () => {
  const { container } = render(<MaterialScreen params={{ id: 'numbers' }} />);
  expect(screen.getByText('Конспект „Числа и деньги“')).toBeInTheDocument();
  expect(container.textContent).not.toMatch(/[\u4e00-\u9fff]/);
  click('Начать сессию');
  expect(useFlow.getState().flow).toMatchObject({ kind: 'session', source: { type: 'material', id: 'numbers' } });
});

test('material: unknown id shows an empty state', () => {
  render(<MaterialScreen params={{ id: 'nope' }} />);
  expect(screen.queryByRole('button', { name: 'Начать сессию' })).toBeNull();
});

test('material: «Повторить на слух» opens the passive mode with this material as source', () => {
  render(<MaterialScreen params={{ id: 'numbers' }} />);
  click(/^Повторить на слух · \d+ мин$/);
  expect(useFlow.getState().flow).toEqual({ kind: 'listen', source: { type: 'material', id: 'numbers' } });
});

test('scenario bank: «Повторить на слух» comes after the active actions and opens the scenario as source', () => {
  render(<ScenarioScreen params={{ id: 'bank' }} />);
  const labels = screen.getAllByRole('button').map((b) => b.textContent ?? '');
  const listen = labels.findIndex((l) => l.startsWith('Повторить на слух'));
  expect(listen).toBeGreaterThan(labels.indexOf('Диалог'));
  click(/^Повторить на слух/);
  expect(useFlow.getState().flow).toEqual({ kind: 'listen', source: { type: 'scenario', id: 'bank' } });
});

test('offline: listen button only when the source has phrases already spoken', () => {
  act(() => {
    useProto.setState({ offline: true });
    useStudy.setState({ learned: [] });
  });
  render(<MaterialScreen params={{ id: 'numbers' }} />);
  expect(screen.queryByRole('button', { name: /Повторить на слух/ })).toBeNull();
  act(() => useStudy.setState({ learned: ['num-total'] }));
  expect(screen.getByRole('button', { name: /Повторить на слух/ })).toBeInTheDocument();
  act(() => useProto.setState({ offline: false }));
});

test('lessons: headphones on open lessons start the passive mode for that lesson; none on locked rows', () => {
  render(<LessonsScreen />);
  const rows = screen.getAllByTestId('lesson-row');
  expect(rows[4].querySelector('button[data-listen]')).toBeNull();
  const btn = rows[1].querySelector('button[data-listen]')!;
  expect(btn.getAttribute('aria-label')).toMatch(/^Повторить на слух: /);
  fireEvent.click(btn);
  expect(useFlow.getState().flow).toEqual({ kind: 'listen', source: { type: 'lesson', index: 1 } });
});
