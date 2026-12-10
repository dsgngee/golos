import type { Page } from '@playwright/test';

export interface ScreenCheck {
  name: string;
  reach(page: Page): Promise<void>;
}

async function fresh(page: Page) {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForFunction(() => !!window.__golos?.runScenario);
  await page.evaluate(() => window.__golos!.runScenario!('reset'));
}

const setStep = (step: string) => async (page: Page) => {
  await fresh(page);
  await page.evaluate((s) => window.__golos!.stores.voice.getState().setStep(s as never), step);
};

/** Setzt ein Szenario nach frischem Start und wartet auf den Titel von «Сегодня». */
const scenario = (id: string) => async (page: Page) => {
  await fresh(page);
  await page.evaluate((s) => window.__golos!.runScenario!(s as never), id);
  await page.getByRole('heading', { name: 'Сегодня', level: 1 }).waitFor();
};

export const screensToCheck: ScreenCheck[] = [
  { name: 'onboarding-welcome', reach: setStep('welcome') },
  { name: 'onboarding-goal', reach: setStep('goal') },
  { name: 'onboarding-level', reach: setStep('level') },
  { name: 'onboarding-consent', reach: setStep('consent') },
  { name: 'onboarding-record', reach: setStep('record') },
  {
    name: 'onboarding-creating',
    reach: async (page) => {
      await setStep('creating')(page);
    },
  },
  { name: 'onboarding-ready', reach: setStep('ready') },
  {
    name: 'onboarding-record-denied',
    reach: async (page) => {
      await fresh(page);
      await page.evaluate(() => {
        window.__golos!.runScenario!('micDenied');
        const v = window.__golos!.stores.voice.getState();
        v.reset();
        v.giveConsent();
        v.startRerecord();
      });
      await page.getByRole('button', { name: 'Записать' }).click();
      await page.getByRole('button', { name: 'Пропустить запись' }).waitFor();
    },
  },
  { name: 'today', reach: scenario('ready') },
  { name: 'today-done', reach: scenario('sessionDone') },
  { name: 'today-missed', reach: scenario('missedDay') },
  { name: 'today-clone-none', reach: scenario('cloneNone') },
  { name: 'today-offline', reach: scenario('offline') },
];
