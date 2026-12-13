import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useNav } from '../app/navigation';
import { t } from '../content/ru';
import { TabBar } from './TabBar';

beforeEach(() => useNav.getState().reset());

test('TabBar renders four Russian tabs and switches', async () => {
  render(<TabBar />);
  expect(screen.getAllByRole('tab').map((el) => el.textContent)).toEqual([
    t.tabs.today,
    t.tabs.course,
    t.tabs.chat,
    t.tabs.progress,
  ]);
  expect(screen.getAllByRole('tab').map((el) => el.textContent)).toEqual(['Сегодня', 'Курс', 'Разговор', 'Прогресс']);
  await userEvent.click(screen.getByRole('tab', { name: 'Курс' }));
  expect(screen.getByRole('tab', { name: 'Курс' })).toHaveAttribute('aria-selected', 'true');
  expect(useNav.getState().tab).toBe('course');
});
