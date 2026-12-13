import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useNav } from '../../app/navigation';
import { SCENARIOS } from '../../app/scenarios';
import { useClock } from '../../store/clock';
import { useProto } from '../../store/proto';
import { PrototypeMenu } from './PrototypeMenu';

beforeEach(() => {
  useClock.getState().reset();
  useProto.setState({ variants: { progressMap: 'C' } });
});

test('menu lists all scenarios and the variant row', () => {
  render(<PrototypeMenu />);
  expect(screen.getByText('Этого раздела не будет в приложении')).toBeInTheDocument();
  expect(screen.getAllByRole('button')).toHaveLength(SCENARIOS.length);
  expect(screen.getByRole('radiogroup', { name: 'Карта произношения' })).toBeInTheDocument();
});

test('menu button runs its scenario', async () => {
  useNav.getState().push({ name: 'profile.home' });
  render(<PrototypeMenu />);
  await userEvent.click(screen.getByRole('button', { name: 'Сбросить всё' }));
  expect(useNav.getState().tab).toBe('today');
});

test('next day advances the clock and shows «Сегодня»', async () => {
  useNav.getState().push({ name: 'profile.home' });
  render(<PrototypeMenu />);
  await userEvent.click(screen.getByRole('button', { name: 'Следующий день' }));
  expect(useClock.getState().offsetDays).toBe(1);
  expect(useNav.getState().tab).toBe('today');
});

test('variant B is selectable', async () => {
  render(<PrototypeMenu />);
  await userEvent.click(screen.getByRole('radio', { name: 'B' }));
  expect(useProto.getState().variants.progressMap).toBe('B');
});
