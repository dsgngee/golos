import { expect, test } from '@playwright/test';

test('reset → Onboarding durchklicken → Tab «Сегодня»', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForFunction(() => !!window.__golos?.runScenario);
  await page.evaluate(() => window.__golos!.runScenario!('reset'));

  await page.getByRole('button', { name: 'Начать' }).click();
  await page.getByRole('button', { name: 'Переезд в Китай' }).click();
  await page.getByRole('button', { name: 'Далее' }).click();
  await page.getByRole('button', { name: 'HSK 1' }).click();
  await page.getByRole('button', { name: 'Далее' }).click();
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Согласен(-на)' }).click();

  await page.getByRole('button', { name: 'Записать' }).click();
  await expect(page.getByRole('button', { name: 'Остановить запись' })).toBeVisible();
  const done = page.getByRole('button', { name: 'Готово', exact: true });
  await expect(done).toBeEnabled({ timeout: 8000 });
  await done.click();

  await expect(page.getByText('Ваш голос готов')).toBeVisible({ timeout: 8000 });
  await page.getByRole('button', { name: 'К занятиям' }).click();
  await expect(page.getByRole('tab', { name: 'Сегодня' })).toBeVisible();
});
