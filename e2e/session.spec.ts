import { expect, test } from '@playwright/test';
import { gotoReady } from './helpers';

test('Sitzung starten und die erste Phrase bis «Следующая фраза» durchspielen', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Fake-Mikrofon gibt es nur im Projekt desktop');
  test.setTimeout(90_000);
  await gotoReady(page);
  await page.getByRole('button', { name: 'Начать' }).click();
  await expect(page.getByText('Фраза 1 / 10')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Записать' })).toBeVisible();

  const nextPhrase = page.getByRole('button', { name: 'Следующая фраза' });
  const further = page.getByRole('button', { name: 'Дальше' });
  const rec = page.getByRole('button', { name: 'Записать' });

  for (let i = 0; i < 30; i++) {
    if (await nextPhrase.isVisible()) break;
    if ((await further.isVisible()) && (await further.isEnabled())) {
      await further.click();
    } else if ((await rec.isVisible()) && (await rec.isEnabled())) {
      await rec.click();
      const stop = page.getByRole('button', { name: 'Остановить запись' });
      await expect(stop).toBeVisible();
      await page.waitForTimeout(1200);
      await stop.click();
      await expect(page.getByRole('button', { name: 'Записать' })).toBeVisible({ timeout: 5000 });
    } else {
      // Ausgabe läuft noch («Дальше» im Schritt «Слушаем» wartet auf das Ende).
      await page.waitForTimeout(300);
    }
    await page.waitForTimeout(250);
  }
  await expect(nextPhrase).toBeVisible();
  await expect(page.getByText(/Следующее повторение/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Я', exact: true })).toBeEnabled();
  await nextPhrase.click();
  await expect(page.getByText('Фраза 2 / 10')).toBeVisible();
});
