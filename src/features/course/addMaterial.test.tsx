import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { useNav } from '../../app/navigation';
import { runScenario } from '../../app/scenarios';
import { sampleTextRu, sampleTextZh } from '../../data/materials';
import { useFlow } from '../../store/flow';
import { allMaterials } from '../../store/materials';
import { AddMaterialFlow, UPLOAD_ACCEPT, countSentences, detectLang, fileKind, formatSize } from './AddMaterialFlow';

beforeEach(() => {
  runScenario('reset');
  runScenario('ready');
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const SOURCE = 'Текст на китайском или русском';
const ANALYZE = /Разобрать на фразы/;
const UPLOAD = 'Загрузить фото или файл';
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const fileInput = () => screen.getByTestId('material-file') as HTMLInputElement;
const pick = (file: File) => fireEvent.change(fileInput(), { target: { files: [file] } });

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

test('fileKind: photo, PDF, text and Word files; others are refused', () => {
  expect(fileKind({ name: 'IMG_2041.HEIC', type: 'image/heic' })).toBe('image');
  expect(fileKind({ name: 'photo.jpg', type: 'image/jpeg' })).toBe('image');
  expect(fileKind({ name: 'urok.pdf', type: '' })).toBe('pdf');
  expect(fileKind({ name: 'notes.txt', type: 'text/plain' })).toBe('text');
  expect(fileKind({ name: 'dialog.docx', type: '' })).toBe('doc');
  expect(fileKind({ name: 'archive.zip', type: 'application/zip' })).toBeNull();
});

test('formatSize: KB below one megabyte, MB with one decimal', () => {
  expect(formatSize(820 * 1024)).toBe('820 КБ');
  expect(formatSize(12)).toBe('1 КБ');
  expect(formatSize(2.4 * 1024 * 1024)).toBe('2,4 МБ');
});

test('source: heading, step 1 of 3, one upload button, no examples or paste', () => {
  render(<AddMaterialFlow />);
  expect(screen.getByRole('heading', { name: 'Свой текст' })).toBeInTheDocument();
  expect(screen.getByText('Шаг 1 из 3')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: UPLOAD })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Пример/ })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Вставить' })).toBeNull();
  expect(screen.queryByRole('button', { name: /Фото страницы|^Файл$/ })).toBeNull();
  expect(screen.getByText('Вставьте или введите текст, чтобы продолжить')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: ANALYZE })).toBeDisabled();
  type(SOURCE, '   ');
  expect(screen.getByRole('button', { name: ANALYZE })).toBeDisabled();
});

test('the upload button opens the native picker for photos, PDF and documents', () => {
  render(<AddMaterialFlow />);
  const input = fileInput();
  expect(input.type).toBe('file');
  expect(input.accept).toBe(UPLOAD_ACCEPT);
  for (const part of ['image/*', '.pdf', '.txt', '.docx']) expect(input.accept).toContain(part);
  // Ohne capture: das Handy bietet Mediathek, Kamera und Dateien an.
  expect(input.hasAttribute('capture')).toBe(false);
  const open = vi.spyOn(input, 'click');
  click(UPLOAD);
  expect(open).toHaveBeenCalledOnce();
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

test('× in the field clears the text', () => {
  render(<AddMaterialFlow />);
  type(SOURCE, sampleTextZh);
  click('Очистить текст');
  expect(screen.getByLabelText(SOURCE)).toHaveValue('');
});

test('a text file is really read into the field and shown as a card', async () => {
  render(<AddMaterialFlow />);
  pick(new File([sampleTextRu], 'vrach.txt', { type: 'text/plain' }));
  await waitFor(() => expect(screen.getByLabelText(SOURCE)).toHaveValue(sampleTextRu));
  expect(screen.getByText('vrach.txt')).toBeInTheDocument();
  expect(screen.getByText('Текстовый файл · 1 КБ · текст загружен')).toBeInTheDocument();
  expect(screen.getByRole('status')).toHaveTextContent('Русский текст');
  expect(screen.queryByRole('button', { name: UPLOAD })).toBeNull();
  expect(screen.getByRole('button', { name: ANALYZE })).toBeEnabled();
});

test('a photo shows a preview, recognition runs, then the text can be checked', () => {
  vi.useFakeTimers();
  // jsdom kennt keine Objekt-URLs.
  Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:photo'), revokeObjectURL: vi.fn() });
  const { container } = render(<AddMaterialFlow />);
  pick(new File(['x'.repeat(2048)], 'IMG_2041.jpg', { type: 'image/jpeg' }));
  expect(container.querySelector('img')).toHaveAttribute('src', 'blob:photo');
  expect(screen.getByRole('status')).toHaveTextContent('Распознаём текст…');
  expect(screen.getByText('Фото · 2 КБ')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: ANALYZE })).toBeDisabled();
  expect(screen.queryByText('Вставьте или введите текст, чтобы продолжить')).toBeNull();
  act(() => vi.advanceTimersByTime(1500));
  expect(screen.getByLabelText(SOURCE)).toHaveValue(sampleTextZh);
  expect(screen.getByText('Фото · 2 КБ · текст распознан, проверьте')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: ANALYZE })).toBeEnabled();
});

test('removing the file drops its text, a late recognition is ignored', () => {
  vi.useFakeTimers();
  render(<AddMaterialFlow />);
  pick(new File(['%PDF'], 'urok-3.pdf', { type: 'application/pdf' }));
  expect(screen.getByText('PDF · 1 КБ')).toBeInTheDocument();
  click('Убрать файл urok-3.pdf');
  act(() => vi.advanceTimersByTime(1500));
  expect(screen.getByLabelText(SOURCE)).toHaveValue('');
  expect(screen.getByRole('button', { name: UPLOAD })).toBeInTheDocument();
});

test('unsupported and too large files show a reason and add nothing', () => {
  render(<AddMaterialFlow />);
  pick(new File(['zip'], 'archive.zip', { type: 'application/zip' }));
  expect(screen.getByRole('alert')).toHaveTextContent('Такой файл не подойдёт');
  const big = new File(['x'], 'scan.pdf', { type: 'application/pdf' });
  Object.defineProperty(big, 'size', { value: 21 * 1024 * 1024 });
  pick(big);
  expect(screen.getByRole('alert')).toHaveTextContent('Файл больше 20 МБ');
  expect(screen.getByRole('button', { name: UPLOAD })).toBeInTheDocument();
});

test('the material name defaults to the file name', async () => {
  render(<AddMaterialFlow />);
  pick(new File([sampleTextRu], 'Урок 5 врач.txt', { type: 'text/plain' }));
  await waitFor(() => expect(screen.getByLabelText(SOURCE)).toHaveValue(sampleTextRu));
  click(ANALYZE);
  click('Дальше');
  expect(screen.getByLabelText('Название')).toHaveValue('Урок 5 врач');
});

test('Russian text: 4 rows with a translation hint, remove one, empty name disables «Готово»', () => {
  render(<AddMaterialFlow />);
  type(SOURCE, sampleTextRu);
  expect(screen.getByRole('status')).toHaveTextContent('Русский текст · примерно 4 фразы, переведём на китайский');
  click(ANALYZE);
  expect(screen.getByText('Шаг 2 из 3')).toBeInTheDocument();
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

test('Chinese text: no translation hint; removing every phrase disables «Дальше»', () => {
  render(<AddMaterialFlow />);
  type(SOURCE, sampleTextZh);
  click(ANALYZE);
  expect(screen.queryAllByText('перевод — проверьте')).toHaveLength(0);
  for (let i = 0; i < 4; i++) fireEvent.click(screen.getAllByRole('button', { name: /Удалить/ })[0]);
  expect(screen.getByRole('button', { name: 'Дальше' })).toBeDisabled();
});

test('finishing adds exactly one material and «К материалу» navigates to it', () => {
  const before = allMaterials().length;
  useFlow.getState().open({ kind: 'addMaterial' });
  render(<AddMaterialFlow />);
  type(SOURCE, sampleTextRu);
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
  type(SOURCE, sampleTextZh);
  click(ANALYZE);
  click('Назад');
  expect(screen.getByLabelText(SOURCE)).toHaveValue(sampleTextZh);
  click('Закрыть');
  expect(useFlow.getState().flow).toBeNull();
});
