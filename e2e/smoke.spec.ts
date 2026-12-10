import { test, expect } from '@playwright/test';
import { gotoReady } from './helpers';

test('page is Russian and titled', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
  await expect(page).toHaveTitle('golos');
});

test('app starts on the Сегодня tab', async ({ page }) => {
  await gotoReady(page);
  await expect(page.getByRole('tab', { name: 'Сегодня' })).toHaveAttribute('aria-selected', 'true');
});
