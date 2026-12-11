import { expect, test } from '@playwright/test';
import { gotoReady } from './helpers';

test('Sitzung starten und die erste Phrase bis «Следующая фраза» durchspielen', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Fake-Mikrofon gibt es nur im Projekt desktop');
  test.setTimeout(90_000);
  await gotoReady(page);
  await page.getByRole('button', { name: 'Начать' }).click();
  await expect(page.getByText('Фраза 1 / 10')).toBeVisible();
  // Erster Schritt der Wiederholung: Der Mittelknopf ist «Дальше», das Mikrofon kommt mit dem Sprechen.
  await expect(page.getByRole('button', { name: 'Дальше' })).toBeVisible();

  const nextPhrase = page.getByRole('button', { name: 'Следующая фраза' });
  const further = page.getByRole('button', { name: 'Дальше' });
  const rec = page.getByRole('button', { name: 'Записать' });
  const listen = page.getByRole('button', { name: 'Послушать' });

  for (let i = 0; i < 30; i++) {
    if (await nextPhrase.isVisible()) break;
    if ((await further.isVisible()) && (await further.isEnabled())) {
      await further.click();
    } else if (await listen.isVisible()) {
      await listen.click();
    } else if ((await rec.isVisible()) && (await rec.isEnabled())) {
      await rec.click();
      const stop = page.getByRole('button', { name: 'Остановить запись' });
      await expect(stop).toBeVisible();
      await page.waitForTimeout(1200);
      await stop.click();
      await expect(stop).toBeHidden({ timeout: 5000 });
      await expect(page.getByRole('button', { name: 'Обрабатываем запись' })).toBeHidden({ timeout: 5000 });
    } else {
      // Ausgabe läuft noch («Звучит фраза») oder die Sperre gegen Doppeltippen hält.
      await page.waitForTimeout(300);
    }
    await page.waitForTimeout(500);
  }
  await expect(nextPhrase).toBeVisible();
  await expect(page.getByText(/Следующее повторение/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Я', exact: true })).toBeEnabled();
  await nextPhrase.click();
  await expect(page.getByText('Фраза 2 / 10')).toBeVisible();
});
