import { render, screen } from '@testing-library/react';
import { Styleguide } from './Styleguide';

test('lists every color token for all three themes', () => {
  render(<Styleguide />);
  expect(screen.getAllByTestId('swatch')).toHaveLength(45);
});

test('shows every contrast rule per theme with comma decimals', () => {
  render(<Styleguide />);
  const rows = screen.getAllByTestId('contrast-row');
  expect(rows).toHaveLength(42);
  expect(rows[0].textContent).toMatch(/\d+,\d{2}/);
});

test('documents every reusable component and state', () => {
  render(<Styleguide />);
  for (const label of [
    'Sheet (inline)',
    'ActionSheet (inline)',
    'Banner',
    'LevelMeter: aus · an',
    'Icons',
    'Sprechtrainer: ToneCurve (normal · kompakt · ohne Hervorhebung)',
    'GradeChip: gut · üben · nicht erkannt',
    'GradeResult (Sitzung): gut · üben · nicht erkannt',
    'SyllableStrip: groß (Analyse) · kompakt mit Tonkurve als Marker',
    'LevelMark: ok · mid · hard (mit und ohne Text)',
    'CloneTag: Klon · Muster · Partner',
    'StepBar (Schritt 1, 4, 7) · ProgressRing (auf Hintergrund, invertiert)',
    'PhraseText: Bühne offen · verdeckt · Blase · Zeile',
    'MicButton: bereit · Aufnahme (Pegel 0,2) · Verarbeitung · gesperrt',
    'Bubble: Partner · Klon · Nutzer',
    'BottomBar (Sitzung, Dialog): Klon · Hinweis in der Wiederholung · Muster ohne Klon',
    'Prototyp-Elemente: VariantSwitch · PrototypeHint',
  ])
    expect(screen.getAllByText(label).length).toBeGreaterThan(0);
  expect(screen.queryAllByRole('dialog')).toHaveLength(0);
  // Großes DOM, viele Textsuchen: im vollen Lauf unter Last länger als die üblichen 5 s.
}, 20_000);

test('has a heading and component sections in light and dark', () => {
  render(<Styleguide />);
  expect(screen.getByRole('heading', { level: 1, name: 'Styleguide golos' })).toBeInTheDocument();
  expect(document.querySelectorAll('[data-testid="component-board"][data-theme]')).toHaveLength(2);
});

test('shows the pinyin sample block with every tone mark', () => {
  render(<Styleguide />);
  const text = screen.getByTestId('pinyin-sample').textContent ?? '';
  for (const ch of 'āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü') expect(text).toContain(ch);
});
