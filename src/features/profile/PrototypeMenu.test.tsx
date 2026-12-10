import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useNav } from '../../app/navigation';
import { PrototypeMenu } from './PrototypeMenu';

test('menu lists the reset scenario', () => {
  render(<PrototypeMenu />);
  expect(screen.getByText('Этого раздела не будет в приложении')).toBeInTheDocument();
  expect(screen.getAllByRole('button')).toHaveLength(1);
});

test('menu button runs its scenario', async () => {
  useNav.getState().switchTab('profile');
  render(<PrototypeMenu />);
  await userEvent.click(screen.getByRole('button', { name: 'Сбросить всё' }));
  expect(useNav.getState().tab).toBe('today');
});
