import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EmptyState } from './EmptyState';

test('EmptyState renders title, body and action', async () => {
  const onClick = vi.fn();
  render(<EmptyState title="Ничего не найдено" body="Попробуйте другой запрос." action={{ label: 'Сбросить фильтры', onClick }} />);
  expect(screen.getByRole('heading', { name: 'Ничего не найдено' })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Сбросить фильтры' }));
  expect(onClick).toHaveBeenCalled();
});
