import { expect, type Page } from '@playwright/test';

/** Lädt die App frisch und setzt sie auf den Anfangszustand (Szenario «ready»). */
export async function gotoReady(page: Page) {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForFunction(() => !!window.__golos?.runScenario);
  await page.evaluate(() => window.__golos!.runScenario!('ready'));
  await expect(page.getByRole('tab', { name: 'Сегодня' })).toBeVisible();
}

export async function noHorizontalOverflow(page: Page): Promise<boolean> {
  return page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
}
