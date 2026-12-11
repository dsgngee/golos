import { readFileSync } from 'node:fs';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { phrases, BANK_PHRASE_ID } from '../data/phrases';
import { useProto } from '../store/proto';
import { LevelMark } from './LevelMark';
import { PhraseText } from './PhraseText';
import { ToneCurve } from './ToneCurve';
import { VariantSwitch } from './VariantSwitch';

const bank = phrases.find((p) => p.id === BANK_PHRASE_ID)!;

test('ToneCurve has a Russian text equivalent for the highlighted syllable', () => {
  render(<ToneCurve syllables={bank.syllables} highlight={6} />);
  expect(screen.getByRole('img', { name: /háng/ })).toBeInTheDocument();
});

test('PhraseText hides pinyin until revealed', () => {
  render(<PhraseText phrase={bank} reveal={{ hanzi: true, pinyin: false, ru: true }} size="stage" />);
  // Verdeckt heißt unscharf an Ort und Stelle und für Screenreader verborgen, darunter die Unterzeile.
  expect(screen.getByText('Пиньинь — после попытки')).toBeInTheDocument();
  expect(screen.getByText('háng').closest('[data-veiled]')).toHaveAttribute('aria-hidden', 'true');
});

test('PhraseText shows pinyin as syllable spans when revealed', () => {
  render(<PhraseText phrase={bank} reveal={{ hanzi: true, pinyin: true, ru: true }} highlight={6} size="stage" />);
  expect(screen.getByText('háng')).toBeInTheDocument();
});

test('VariantSwitch offers three radios and writes the variant', async () => {
  render(<VariantSwitch variantKey="progressMap" />);
  expect(screen.getAllByRole('radio')).toHaveLength(3);
  await userEvent.click(screen.getByRole('radio', { name: 'A' }));
  expect(useProto.getState().variants.progressMap).toBe('A');
});

test('LevelMark exposes its level as label', () => {
  render(<LevelMark level="hard" />);
  expect(screen.getByLabelText('трудно')).toBeInTheDocument();
});

test('ToneCurve renders one fixed-size label cell per syllable (compact: neighbours only)', () => {
  const { unmount } = render(<ToneCurve syllables={bank.syllables} highlight={6} />);
  expect(screen.getAllByTestId('tone-cell')).toHaveLength(bank.syllables.length);
  unmount();
  render(<ToneCurve syllables={bank.syllables} highlight={6} compact />);
  expect(screen.getAllByTestId('tone-cell')).toHaveLength(3);
});

test('partner bubble keeps placeholder and highlight in ink (contrast on surfaceMuted)', () => {
  const css = readFileSync('src/ui/Bubble.module.css', 'utf8');
  const partner = css.slice(css.indexOf('.partner'), css.indexOf('}', css.indexOf('.partner')));
  expect(partner).toContain('--ph-color: var(--ink)');
  expect(partner).toContain('--hl-color: var(--ink)');
  const clone = css.slice(css.indexOf('.clone'), css.indexOf('}', css.indexOf('.clone')));
  expect(clone).toContain('--ph-color: var(--on-inverse)');
});
