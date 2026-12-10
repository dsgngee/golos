import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import { FlowHost } from '../../app/FlowHost';
import { runScenario } from '../../app/scenarios';
import { phraseById } from '../../data/phrases';
import { soundGrid, spots, toneLevels } from '../../data/progress';
import { today } from '../../store/clock';
import { useClips } from '../../store/clips';
import { useFlow } from '../../store/flow';
import { storageKey } from '../../store/persist';
import { useProto } from '../../store/proto';
import { useStudy } from '../../store/study';
import { useUi } from '../../store/ui';
import { useVoice } from '../../store/voice';
import { beforeAfter } from './BeforeAfter';
import { ProgressScreen } from './ProgressScreen';

const mocks = vi.hoisted(() => ({ playClip: vi.fn(() => Promise.resolve()), speak: vi.fn(() => Promise.resolve({ silent: true })) }));
vi.mock('../../audio/playClip', () => ({ playClip: mocks.playClip }));
vi.mock('../../audio/speech', async (orig) => ({ ...(await orig<object>()), speak: mocks.speak }));

beforeEach(() => {
  runScenario('reset');
  useUi.setState({ progressSegment: 'map' });
  useFlow.getState().close();
  mocks.playClip.mockClear();
  mocks.speak.mockClear();
});

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const variant = (v: string) => fireEvent.click(screen.getByRole('radio', { name: v }));
const clip = (phraseId: string, at: number) => useClips.getState().add({ phraseId, url: `blob:${phraseId}-${at}`, durationMs: 1000, day: today(), at });

test('Standard C zeigt die Zeile «Все звуки»', () => {
  render(<ProgressScreen />);
  expect(screen.getByRole('button', { name: /Все звуки · 16/ })).toHaveAttribute('aria-expanded', 'false');
});

test('A zeigt das Raster mit 12 Lauten', () => {
  render(<ProgressScreen />);
  variant('A');
  expect(screen.getAllByTestId('sound-tile')).toHaveLength(12);
  expect(soundGrid).toHaveLength(12);
});

test('B zeigt «Трудные места · 4» und «Уже уверенно · 7», hard vor mid', () => {
  render(<ProgressScreen />);
  variant('B');
  expect(screen.getByText('Трудные места · 4')).toBeInTheDocument();
  const ok = Object.values(toneLevels).filter((l) => l === 'ok').length + soundGrid.filter((s) => s.level === 'ok').length;
  expect(screen.getByText(`Уже уверенно · ${ok}`)).toBeInTheDocument();
  const rows = screen.getAllByTestId('spot-row').map((r) => r.getAttribute('data-spot'));
  expect(rows).toEqual(['tone2', 'sound-r', 'sound-q', 'tone3-sandhi']);
});

test('die Variante B bleibt nach dem Rehydrieren', async () => {
  const { unmount } = render(<ProgressScreen />);
  variant('B');
  unmount();
  const stored = localStorage.getItem(storageKey('proto'))!;
  useProto.setState({ variants: { progressMap: 'C' } });
  localStorage.setItem(storageKey('proto'), stored);
  await useProto.persist.rehydrate();
  render(<ProgressScreen />);
  expect(screen.getByText('Трудные места · 4')).toBeInTheDocument();
});

test('Segment «Дневник» entfernt den Variantenschalter', () => {
  render(<ProgressScreen />);
  expect(screen.getByRole('radiogroup', { name: 'Вариант' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('radio', { name: 'Дневник' }));
  expect(screen.queryByRole('radiogroup', { name: 'Вариант' })).toBeNull();
  expect(useUi.getState().progressSegment).toBe('diary');
});

test('Bereitschaft bei level 2 ist «60 %»', () => {
  useStudy.setState({ level: 2 });
  render(<ProgressScreen />);
  expect(screen.getByText('Готовность к HSK 2')).toBeInTheDocument();
  expect(screen.getByText('60 %')).toBeInTheDocument();
  expect(screen.getByRole('img', { name: /Готовность к HSK 2: 60 %/ })).toBeInTheDocument();
});

test('kein Prozentwert außer der Bereitschaft, in allen Varianten', () => {
  const { container } = render(<ProgressScreen />);
  for (const v of ['A', 'B', 'C']) {
    variant(v);
    expect(container.textContent!.match(/\d+\s?%/g)).toHaveLength(1);
  }
});

test('Tipp auf «2-й тон» öffnet den Spot, «Потренировать» die Sitzung', () => {
  render(
    <>
      <ProgressScreen />
      <FlowHost />
    </>,
  );
  fireEvent.click(screen.getAllByRole('button', { name: /2-й тон/ })[0]);
  expect(useFlow.getState().flow).toEqual({ kind: 'spot', id: 'tone2' });
  expect(screen.getByRole('heading', { name: '2-й тон' })).toBeInTheDocument();
  click('Потренировать');
  expect(useFlow.getState().flow).toEqual({ kind: 'session', source: { type: 'spot', id: 'tone2' } });
});

test('ein Ton ohne eigenen Spot ist keine Schaltfläche', () => {
  render(<ProgressScreen />);
  variant('A');
  expect(screen.getByText('1-й тон')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /1-й тон/ })).toBeNull();
  expect(screen.getByRole('button', { name: /3-й тон/ })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /^zh/ })).toBeNull();
  expect(screen.getByRole('button', { name: /^r,/ })).toBeInTheDocument();
});

test('C: «Все звуки» klappt das Raster inline auf', () => {
  render(<ProgressScreen />);
  expect(screen.queryAllByTestId('sound-tile')).toHaveLength(0);
  click(/Все звуки/);
  expect(screen.getByRole('button', { name: /Все звуки/ })).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getAllByTestId('sound-tile')).toHaveLength(12);
  expect(screen.getAllByTestId('spot-row')).toHaveLength(3);
});

test('beforeAfter: echte Clips der Spot-Phrasen, sonst Beispiel', () => {
  const spot = spots.find((s) => s.id === 'tone2')!;
  expect(beforeAfter(spot)).toEqual({ sample: true });
  clip('flat-when', 5); // gehört nicht zu tone2
  expect(beforeAfter(spot).sample).toBe(true);
  const a = clip('bank-card', 10);
  const b = clip('taxi-airport', 30);
  clip('bank-phone', 20);
  const r = beforeAfter(spot);
  expect(r.sample).toBe(false);
  expect(r.before?.id).toBe(a);
  expect(r.after?.id).toBe(b);
});

test('«▶ до / ▶ после» spielen echte Clips, sonst simulieren sie 1,5 s mit «пример»', () => {
  vi.useFakeTimers();
  try {
    render(<ProgressScreen />);
    expect(screen.getAllByText('пример').length).toBeGreaterThan(0);
    const before = screen.getAllByRole('button', { name: /^До:/ })[0];
    fireEvent.click(before);
    expect(mocks.playClip).not.toHaveBeenCalled();
    expect(before).toHaveAttribute('aria-pressed', 'true');
    act(() => void vi.advanceTimersByTime(1500));
    expect(before).toHaveAttribute('aria-pressed', 'false');
  } finally {
    vi.useRealTimers();
  }
  clip('bank-card', 1);
  clip('taxi-airport', 2);
  const { container } = render(<ProgressScreen />);
  const row = within(container).getAllByTestId('spot-row')[0];
  fireEvent.click(within(row).getByRole('button', { name: /^После:/ }));
  expect(mocks.playClip).toHaveBeenCalledWith('blob:taxi-airport-2');
});

test('SpotFlow: Minimalpaar spricht Hanzi mit «клон»/«образец», eigene Aufnahmen neueste zuerst', () => {
  useVoice.setState({ clone: 'ready' });
  clip('bank-card', 1);
  clip('bank-phone', 2);
  useFlow.getState().open({ kind: 'spot', id: 'tone2' });
  render(<FlowHost />);
  fireEvent.click(screen.getByRole('button', { name: /háng/ }));
  expect(mocks.speak).toHaveBeenCalledWith('航', { voice: 'clone', rate: 'slow' });
  expect(screen.getAllByText('клон').length).toBeGreaterThan(0);
  const items = screen.getAllByTestId('own-clip');
  expect(items).toHaveLength(2);
  expect(items[0]).toHaveTextContent(phraseById('bank-phone').hanzi);
  fireEvent.click(within(items[0]).getByRole('button', { name: 'Воспроизвести' }));
  expect(mocks.playClip).toHaveBeenCalledWith('blob:bank-phone-2');
});

test('SpotFlow zeigt das Datum eigener Aufnahmen auf Russisch statt ISO', () => {
  clip('bank-card', 1);
  useFlow.getState().open({ kind: 'spot', id: 'tone2' });
  render(<FlowHost />);
  const item = screen.getByTestId('own-clip');
  expect(item).toHaveTextContent('Сегодня');
  expect(item.textContent).not.toMatch(/\d{4}-\d{2}-\d{2}/);
});

test('SpotFlow ohne Aufnahmen und mit Klon none: «образец», Hinweistext', () => {
  useVoice.setState({ clone: 'none' });
  useFlow.getState().open({ kind: 'spot', id: 'tone2' });
  render(<FlowHost />);
  expect(screen.getAllByText('образец').length).toBeGreaterThan(0);
  expect(screen.queryAllByTestId('own-clip')).toHaveLength(0);
  expect(screen.getByText('Записей по этому месту пока нет.')).toBeInTheDocument();
});

test('SpotFlow: Seite des Sandhi-Paars ohne Hanzi ist nur Text', () => {
  useFlow.getState().open({ kind: 'spot', id: 'tone3-sandhi' });
  render(<FlowHost />);
  expect(screen.getByRole('button', { name: /ní hǎo/ })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /nǐ hǎo/ })).toBeNull();
  expect(screen.getByText('nǐ hǎo')).toBeInTheDocument();
});

test('SpotFlow mit unbekannter ID zeigt einen leeren Zustand', () => {
  useFlow.getState().open({ kind: 'spot', id: 'nope' });
  render(<FlowHost />);
  expect(screen.getByRole('heading', { name: 'Место не найдено' })).toBeInTheDocument();
});

test('Daten: pairHanzi je Spot, Hanzi nur aus echten Zeichen', () => {
  expect(spots.map((s) => s.pairHanzi)).toEqual([
    ['航', '沆'],
    ['入', '树'],
    ['去', '句'],
    ['你好', null],
  ]);
  for (const s of spots) {
    expect(s.pairHanzi).toHaveLength(2);
    for (const h of s.pairHanzi!) if (h !== null) expect(h).toMatch(/^[\u4e00-\u9fff]+$/);
  }
});
