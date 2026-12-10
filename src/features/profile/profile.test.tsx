import { render, screen } from '@testing-library/react';
import { ProfileScreen } from './ProfileScreen';

test('profile shows its title and the prototype menu', () => {
  render(<ProfileScreen />);
  expect(screen.getByRole('heading', { name: 'Профиль' })).toBeInTheDocument();
  expect(screen.getByRole('region', { name: 'Прототип' })).toBeInTheDocument();
});
