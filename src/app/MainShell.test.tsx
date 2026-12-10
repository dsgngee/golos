import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MainShell } from './MainShell';
import { useNav } from './navigation';

beforeEach(() => useNav.getState().reset());

test('shows the today tab first with four tabs', () => {
  render(<MainShell />);
  expect(screen.getAllByRole('tab')).toHaveLength(4);
  expect(screen.getByRole('tab', { name: 'Сегодня' })).toHaveAttribute('aria-selected', 'true');
  expect(screen.getByRole('heading', { name: 'Сегодня' })).toBeInTheDocument();
});

test('switching tabs shows the matching screen', async () => {
  render(<MainShell />);
  await userEvent.click(screen.getByRole('tab', { name: 'Курс' }));
  expect(screen.getByRole('heading', { name: 'Курс' })).toBeVisible();
  await userEvent.click(screen.getByRole('tab', { name: 'Прогресс' }));
  expect(screen.getByRole('heading', { name: 'Прогресс' })).toBeVisible();
});

test('a pushed profile screen replaces the root screen', () => {
  render(<MainShell />);
  act(() => useNav.getState().push({ name: 'profile.voice' }));
  expect(screen.queryByTestId('screen-placeholder')).toBeNull();
});
