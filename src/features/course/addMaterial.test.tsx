import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { useNav } from '../../app/navigation';
import { runScenario } from '../../app/scenarios';
import { sampleTextZh } from '../../data/materials';
import { useFlow } from '../../store/flow';
import { allMaterials } from '../../store/materials';
import { AddMaterialFlow, countSentences, detectLang } from './AddMaterialFlow';

beforeEach(() => {
  runScenario('reset');
  runScenario('ready');
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const SOURCE = 'Текст на китайском или русском';
const ANALYZE = /Разобрать на фразы/;
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

test('detectLang: zh, ru, null', () => {
  expect(detectLang('我想办一张银行卡')).toBe('zh');
  expect(detectLang('Мне нужно к врачу')).toBe('ru');
  expect(detectLang('hello')).toBeNull();
  expect(detectLang('   ')).toBeNull();
});

test('countSentences: counts sentences, at least one', () => {
  expect(countSentences(sampleTextZh)).toBe(4);
  expect(countSentences('Привет. Как дела?')).toBe(2);
  expect(countSentences('без точки')).toBe(1);
});

test('source: heading, step 1 of 3, the reason and a disabled button while empty', () => {
  render(<AddMaterialFlow />);
  expect(screen.getByRole('heading', { name: 'Свой текст' })).toBeInTheDocument();
  expect(screen.getByText('Шаг 1 из 3')).toBeInTheDocument();
  expect(screen.getByText('Вставьте или введите текст, чтобы продолжить')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: ANALYZE })).toBeDisabled();
  type(SOURCE, '   ');
  expect(screen.getByRole('button', { name: ANALYZE })).toBeDisabled();
});

test('the language is detected live under the field', () => {
  render(<AddMaterialFlow />);
  type(SOURCE, sampleTextZh);
  expect(screen.getByRole('status')).toHaveTextContent('Китайский текст · примерно 4 фразы');
  expect(screen.getByText(`${sampleTextZh.length} / 2 000`)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: ANALYZE })).toBeEnabled();
  expect(screen.queryByText('Вставьте или введите текст, чтобы продолжить')).toBeNull();
});

test('unknown language: hint in place, button stays disabled', () => {
  render(<AddMaterialFlow />);
  type(SOURCE, 'hello');
  expect(screen.getByRole('status')).toHaveTextContent(/Язык не распознан/);
  expect(screen.getByRole('button', { name: ANALYZE })).toBeDisabled();
});

test('× in the field clears the text and brings back «Вставить»', () => {
  render(<AddMaterialFlow />);
  type(SOURCE, sampleTextZh);
  click('Очистить текст');
  expect(screen.getByLabelText(SOURCE)).toHaveValue('');
  expect(screen.getByRole('button', { name: 'Вставить' })).toBeInTheDocument();
});

test('«Вставить» reads the clipboard', async () => {
  vi.stubGlobal('navigator', { ...navigator, clipboard: { readText: vi.fn().mockResolvedValue('Мне нужно к врачу.') } });
  render(<AddMaterialFlow />);
  click('Вставить');
  await waitFor(() => expect(screen.getByLabelText(SOURCE)).toHaveValue('Мне нужно к врачу.'));
  expect(screen.getByRole('status')).toHaveTextContent('Русский текст');
});

test('«Вставить» without clipboard access keeps the field empty and focuses it', async () => {
  vi.stubGlobal('navigator', { ...navigator, clipboard: { readText: vi.fn().mockRejectedValue(new Error('denied')) } });
  render(<AddMaterialFlow />);
  click('Вставить');
  await waitFor(() => expect(screen.getByLabelText(SOURCE)).toHaveFocus());
  expect(screen.getByLabelText(SOURCE)).toHaveValue('');
});

test('«Файл» fills the Chinese sample and leads straight to the phrases', () => {
  render(<AddMaterialFlow />);
  click('Файл');
  click(ANALYZE);
  expect(screen.getByText('Шаг 2 из 3')).toBeInTheDocument();
  expect(screen.queryAllByText('перевод — проверьте')).toHaveLength(0);
  expect(screen.getAllByRole('button', { name: /Удалить/ })).toHaveLength(4);
});

test('Russian example: 4 rows with a translation hint, remove one, empty name disables «Готово»', () => {
  render(<AddMaterialFlow />);
  click('Пример: русский');
  expect(screen.getByRole('status')).toHaveTextContent('Русский текст · примерно 4 фразы, переведём на китайский');
  click(ANALYZE);
  expect(screen.getAllByText('перевод — проверьте')).toHaveLength(4);
  fireEvent.click(screen.getAllByRole('button', { name: /Удалить/ })[0]);
  expect(screen.getAllByText('перевод — проверьте')).toHaveLength(3);
  click('Дальше');
  expect(screen.getByText('Шаг 3 из 3')).toBeInTheDocument();
  type('Название', '');
  expect(screen.getByRole('button', { name: 'Готово' })).toBeDisabled();
  type('Название', '  ');
  expect(screen.getByRole('button', { name: 'Готово' })).toBeDisabled();
});

test('removing every phrase disables «Дальше» on the review step', () => {
  render(<AddMaterialFlow />);
  click('Пример: 中文');
  click(ANALYZE);
  for (let i = 0; i < 4; i++) fireEvent.click(screen.getAllByRole('button', { name: /Удалить/ })[0]);
  expect(screen.getByRole('button', { name: 'Дальше' })).toBeDisabled();
});

test('finishing adds exactly one material and «К материалу» navigates to it', () => {
  const before = allMaterials().length;
  useFlow.getState().open({ kind: 'addMaterial' });
  render(<AddMaterialFlow />);
  click('Пример: русский');
  click(ANALYZE);
  fireEvent.click(screen.getAllByRole('button', { name: /Удалить/ })[0]);
  click('Дальше');
  type('Название', ' Врач ');
  click('Готово');
  expect(screen.getByText('Материал готов')).toBeInTheDocument();
  expect(screen.queryByText(/Шаг \d из 3/)).toBeNull();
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

test('back from the phrases returns to the text, × closes the flow', () => {
  useFlow.getState().open({ kind: 'addMaterial' });
  render(<AddMaterialFlow />);
  click('Пример: 中文');
  click(ANALYZE);
  click('Назад');
  expect(screen.getByLabelText(SOURCE)).toHaveValue(sampleTextZh);
  click('Закрыть');
  expect(useFlow.getState().flow).toBeNull();
});
