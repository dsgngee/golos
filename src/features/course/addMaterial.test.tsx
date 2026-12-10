import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, test } from 'vitest';
import { useNav } from '../../app/navigation';
import { runScenario } from '../../app/scenarios';
import { useFlow } from '../../store/flow';
import { allMaterials } from '../../store/materials';
import { AddMaterialFlow, detectLang } from './AddMaterialFlow';

beforeEach(() => {
  runScenario('reset');
  runScenario('ready');
});

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

test('detectLang: zh, ru, null', () => {
  expect(detectLang('我想办一张银行卡')).toBe('zh');
  expect(detectLang('Мне нужно к врачу')).toBe('ru');
  expect(detectLang('hello')).toBeNull();
  expect(detectLang('   ')).toBeNull();
});

test('source: «Дальше» is disabled for empty or blank text', () => {
  render(<AddMaterialFlow />);
  expect(screen.getByRole('button', { name: 'Дальше' })).toBeDisabled();
  type('Текст', '   ');
  expect(screen.getByRole('button', { name: 'Дальше' })).toBeDisabled();
  type('Текст', 'abc');
  expect(screen.getByRole('button', { name: 'Дальше' })).toBeEnabled();
});

test('unknown language shows a hint and goes back to the source', () => {
  render(<AddMaterialFlow />);
  type('Текст', 'hello');
  click('Дальше');
  expect(screen.getByText(/Не удалось определить язык/)).toBeInTheDocument();
  click('Назад');
  expect(screen.getByLabelText('Текст')).toHaveValue('hello');
});

test('«Файл» fills the Chinese sample and is detected as Chinese', () => {
  render(<AddMaterialFlow />);
  click('Файл');
  click('Дальше');
  expect(screen.getByText('Распознан китайский текст')).toBeInTheDocument();
  click('Дальше');
  expect(screen.queryAllByText('перевод — проверьте')).toHaveLength(0);
  expect(screen.getAllByRole('button', { name: /Удалить/ })).toHaveLength(4);
});

test('Russian example: 4 rows with a translation hint, remove one, empty name disables «Готово»', () => {
  render(<AddMaterialFlow />);
  click('Пример: русский текст');
  click('Дальше');
  expect(screen.getByText('Распознан русский текст — переведём на китайский')).toBeInTheDocument();
  click('Дальше');
  expect(screen.getAllByText('перевод — проверьте')).toHaveLength(4);
  fireEvent.click(screen.getAllByRole('button', { name: /Удалить/ })[0]);
  expect(screen.getAllByText('перевод — проверьте')).toHaveLength(3);
  click('Дальше');
  type('Название', '');
  expect(screen.getByRole('button', { name: 'Готово' })).toBeDisabled();
  type('Название', '  ');
  expect(screen.getByRole('button', { name: 'Готово' })).toBeDisabled();
});

test('removing every phrase disables «Дальше» on the review step', () => {
  render(<AddMaterialFlow />);
  click('Пример: китайский текст');
  click('Дальше');
  click('Дальше');
  for (let i = 0; i < 4; i++) fireEvent.click(screen.getAllByRole('button', { name: /Удалить/ })[0]);
  expect(screen.getByRole('button', { name: 'Дальше' })).toBeDisabled();
});

test('finishing adds exactly one material and «К материалу» navigates to it', () => {
  const before = allMaterials().length;
  useFlow.getState().open({ kind: 'addMaterial' });
  render(<AddMaterialFlow />);
  click('Пример: русский текст');
  click('Дальше');
  click('Дальше');
  fireEvent.click(screen.getAllByRole('button', { name: /Удалить/ })[0]);
  click('Дальше');
  type('Название', ' Врач ');
  click('Готово');
  expect(screen.getByText('Материал готов')).toBeInTheDocument();
  expect(allMaterials()).toHaveLength(before + 1);
  const added = allMaterials()[before];
  expect(added).toMatchObject({ title: 'Врач', lang: 'ru' });
  expect(added.phraseIds).toHaveLength(3);
  click('К материалу');
  expect(allMaterials()).toHaveLength(before + 1);
  expect(useFlow.getState().flow).toBeNull();
  const nav = useNav.getState();
  expect(nav.tab).toBe('course');
  const stack = nav.stacks.course;
  expect(stack[stack.length - 1]).toEqual({ name: 'course.material', params: { id: added.id } });
});

test('back goes one step up and × closes the flow', () => {
  useFlow.getState().open({ kind: 'addMaterial' });
  render(<AddMaterialFlow />);
  click('Пример: китайский текст');
  click('Дальше');
  click('Назад');
  expect(screen.getByLabelText('Текст')).toBeInTheDocument();
  click('Закрыть');
  expect(useFlow.getState().flow).toBeNull();
});
