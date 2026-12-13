import type { Locator, Page } from '@playwright/test';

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

const MATERIAL_SOURCE = 'Текст на китайском или русском';
const MATERIAL_RU = 'У меня болит голова. Кажется, у меня температура. Есть лекарство от простуды?';
const MATERIAL_ZH = '我想寄一个包裹。寄到俄罗斯要多少钱？';
/** 1×1-PNG als Foto für den Upload. */
const TINY_PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

async function openAddMaterial(page: Page) {
  await scenario('ready')(page);
  await page.evaluate(() => window.__golos!.stores.flow.getState().open({ kind: 'addMaterial' }));
  await page.getByRole('button', { name: 'Загрузить фото или файл' }).waitFor();
}

/** Öffnet die Sitzung (heute oder Übung «В банке») und setzt optional einen Zwischenzustand des Items. */
const session =
  (opts: { scenario?: string; source?: unknown; item?: Record<string, unknown>; after?: (page: Page) => Promise<void> } = {}) =>
  async (page: Page) => {
    await scenario(opts.scenario ?? 'ready')(page);
    await page.evaluate((src) => window.__golos!.stores.flow.getState().open({ kind: 'session', source: src as never }), opts.source ?? { type: 'today' });
    await page.getByText(/Фраза 1 \/ /).waitFor();
    if (opts.item) await page.evaluate((it) => window.__golos!.session!.setItem(it as never), opts.item);
    if (opts.after) await opts.after(page);
  };
/**
 * Eine Antwort im Dialog, bis der Wechsel gezählt ist (`counted` sichtbar). Mit Mikrofon (Chromium mit Fake-Gerät,
 * durchgehender Ton) wird echt aufgenommen; eine dennoch stille Aufnahme («Не расслышали») wird wiederholt.
 * Ohne Mikrofon (WebKit) zählt der Weg «Продолжить без записи» wie eine Aufnahme.
 */
async function answerTurn(page: Page, counted: Locator) {
  const stop = page.getByRole('button', { name: 'Остановить запись' });
  const skip = page.getByRole('button', { name: 'Продолжить без записи' });
  for (let attempt = 0; attempt < 3; attempt++) {
    await page.getByRole('button', { name: 'Записать' }).and(page.locator(':enabled')).click();
    await stop.or(skip).first().waitFor();
    if (await skip.isVisible()) {
      await skip.click();
    } else {
      await page.waitForTimeout(800);
      await stop.click();
    }
    try {
      await counted.waitFor({ timeout: 4000 });
      return;
    } catch {
      // Gleicher Wechsel, Aufnahme war still: noch einmal.
    }
  }
  throw new Error('Dialog: Antwort wurde nicht gezählt');
}

/** Öffnet den Dialog «В банке», führt `turns` Wechsel aus und hört optional den Klon; `chip` öffnet das Analyse-Sheet. */
const dialogTo =
  (turns: number, cloneOnly: boolean, chip?: number) =>
  async (page: Page) => {
    await scenario('ready')(page);
    await page.evaluate(() => window.__golos!.stores.flow.getState().open({ kind: 'dialog', id: 'bank' }));
    await page.getByText('Ваша очередь').waitFor();
    for (let i = 0; i < turns; i++) {
      await page.getByRole('button', { name: /^Клон/ }).click();
      // Gezählt ist die Antwort, wenn der Kopf den nächsten Wechsel zeigt bzw. das Ende erscheint.
      const counted =
        i < 4 ? page.getByText(new RegExp(`· ${i + 2} / 5$`)) : page.getByRole('heading', { name: 'Диалог завершён' });
      await answerTurn(page, counted);
    }
    if (cloneOnly) {
      await page.getByRole('button', { name: /^Клон/ }).click();
      await page.getByRole('button', { name: 'Записать' }).and(page.locator(':enabled')).waitFor();
    }
    if (chip !== undefined) await page.getByRole('button', { name: 'Показать разбор реплики' }).nth(chip).click();
  };
/** Öffnet den Tab «Курс» im vorbereiteten Zustand, optional direkt einen Unterscreen. */
const course =
  (screen?: { name: string; params?: Record<string, string> }) =>
  async (page: Page) => {
    await scenario('ready')(page);
    await page.evaluate((sc) => {
      const nav = window.__golos!.stores.nav.getState();
      nav.switchTab('course');
      if (sc) nav.push(sc as never);
    }, screen);
    await page.locator('main:not([hidden]) h1').first().waitFor();
  };

/** Öffnet «Прогресс» mit der gewählten Kartenvariante; `after` führt weitere Schritte aus. */
const progressMap =
  (variant: 'A' | 'B' | 'C', after?: (page: Page) => Promise<void>) =>
  async (page: Page) => {
    await scenario('ready')(page);
    await page.evaluate((v) => {
      window.__golos!.stores.proto.getState().setVariant('progressMap', v);
      window.__golos!.stores.nav.getState().switchTab('progress');
    }, variant);
    await page.locator('main:not([hidden]) h1').first().waitFor();
    if (after) await after(page);
  };

/** Öffnet «Профиль» über das Zahnrad auf «Сегодня» im gewählten Szenario, optional direkt einen Unterscreen. */
const profile =
  (opts: { scenario?: string; screen?: string; after?: (page: Page) => Promise<void> } = {}) =>
  async (page: Page) => {
    await scenario(opts.scenario ?? 'ready')(page);
    await page.evaluate((sc) => {
      const nav = window.__golos!.stores.nav.getState();
      nav.switchTab('today');
      nav.push({ name: 'profile.home' });
      if (sc) nav.push({ name: sc } as never);
    }, opts.screen);
    await page.locator('main:not([hidden]) h1').first().waitFor();
    if (opts.after) await opts.after(page);
  };

const bank = { type: 'scenario', id: 'bank' };
const work = { firstGrade: 'work', lastGrade: 'work' };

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
  { name: 'session-context', reach: session() },
  { name: 'session-listen', reach: session({ source: bank, item: { step: 'listen' } }) },
  { name: 'session-speak-review', reach: session({ item: { step: 'speak' } }) },
  { name: 'session-analysis', reach: session({ source: bank, item: { step: 'analysis', ...work } }) },
  {
    name: 'session-analysis-details',
    reach: session({
      source: bank,
      item: { step: 'analysis', ...work },
      after: async (page) => {
        await page.getByRole('button', { name: 'Подробнее' }).click();
        await page.getByRole('img', { name: 'неуверенно' }).waitFor();
      },
    }),
  },
  { name: 'session-correction', reach: session({ source: bank, item: { step: 'correction', ...work, correctionTries: 1 } }) },
  { name: 'session-next', reach: session({ source: bank, item: { step: 'next', ...work, finalGrade: 'work', correctionTries: 2 } }) },
  { name: 'session-unrecognized', reach: session({ source: bank, item: { step: 'speak', lastGrade: 'unrecognized' } }) },
  {
    name: 'session-mic-denied',
    reach: session({
      scenario: 'micDenied',
      source: bank,
      item: { step: 'speak' },
      after: async (page) => {
        await page.getByRole('button', { name: 'Записать' }).click();
        await page.getByRole('button', { name: 'Продолжить без записи' }).waitFor();
      },
    }),
  },
  {
    name: 'session-summary',
    reach: session({
      after: async (page) => {
        await page.evaluate(() => {
          window.__golos!.session!.addResult({ phraseId: 'bank-card', firstGrade: 'work', finalGrade: 'good', correctionTries: 2, clipIds: [] });
          const st = window.__golos!.stores.study.getState();
          st.session!.queue.forEach((x) => st.completeItem(x.phraseId, x.kind === 'new' ? 'work' : 'good'));
        });
        await page.getByRole('heading', { name: 'Сессия завершена' }).waitFor();
      },
    }),
  },
  {
    name: 'listen',
    reach: async (page) => {
      await scenario('ready')(page);
      await page.evaluate(() => window.__golos!.stores.flow.getState().open({ kind: 'listen' }));
      await page.getByRole('button', { name: 'Пауза' }).waitFor();
    },
  },
  {
    name: 'listen-pick',
    reach: async (page) => {
      await scenario('ready')(page);
      await page.evaluate(() => window.__golos!.stores.flow.getState().open({ kind: 'listen' }));
      await page.getByRole('button', { name: /^Источник:/ }).click();
      await page.getByRole('dialog', { name: 'Что повторить?' }).waitFor();
    },
  },
  {
    name: 'listen-material',
    reach: async (page) => {
      await scenario('ready')(page);
      await page.evaluate(() => window.__golos!.stores.flow.getState().open({ kind: 'listen', source: { type: 'material', id: 'numbers' } }));
      await page.getByRole('button', { name: 'Пауза' }).waitFor();
    },
  },
  {
    name: 'listen-pause',
    reach: async (page) => {
      await scenario('ready')(page);
      await page.evaluate(() => window.__golos!.stores.flow.getState().open({ kind: 'listen' }));
      await page.getByRole('button', { name: 'Пауза' }).click();
      await page.getByRole('button', { name: 'Воспроизвести' }).waitFor();
    },
  },
  { name: 'course', reach: course() },
  { name: 'course-lessons', reach: course({ name: 'course.lessons' }) },
  { name: 'course-scenario', reach: course({ name: 'course.scenario', params: { id: 'bank' } }) },
  { name: 'course-scenario-empty', reach: course({ name: 'course.scenario', params: { id: 'doctor' } }) },
  { name: 'course-material', reach: course({ name: 'course.material', params: { id: 'numbers' } }) },
  {
    name: 'material-source',
    reach: async (page) => {
      await openAddMaterial(page);
    },
  },
  {
    name: 'material-source-filled',
    reach: async (page) => {
      await openAddMaterial(page);
      await page.getByLabel(MATERIAL_SOURCE).fill(MATERIAL_RU);
      await page.getByRole('status').waitFor();
    },
  },
  {
    name: 'material-source-photo',
    reach: async (page) => {
      await openAddMaterial(page);
      await page.getByTestId('material-file').setInputFiles({ name: 'IMG_2041.png', mimeType: 'image/png', buffer: Buffer.from(TINY_PNG, 'base64') });
      await page.getByText(/текст распознан/).waitFor();
    },
  },
  {
    name: 'material-review-ru',
    reach: async (page) => {
      await openAddMaterial(page);
      await page.getByLabel(MATERIAL_SOURCE).fill(MATERIAL_RU);
      await page.getByRole('button', { name: /Разобрать на фразы/ }).click();
      await page.getByText('перевод — проверьте').first().waitFor();
    },
  },
  {
    name: 'material-done',
    reach: async (page) => {
      await openAddMaterial(page);
      await page.getByLabel(MATERIAL_SOURCE).fill(MATERIAL_ZH);
      await page.getByRole('button', { name: /Разобрать на фразы/ }).click();
      await page.getByRole('button', { name: 'Дальше' }).click();
      await page.getByRole('button', { name: 'Готово' }).click();
      await page.getByRole('heading', { name: 'Материал готов' }).waitFor();
    },
  },
  { name: 'dialog-turn', reach: dialogTo(0, false) },
  { name: 'dialog-after-clone', reach: dialogTo(0, true) },
  { name: 'dialog-analysis-sheet', reach: dialogTo(3, false, 2) },
  { name: 'dialog-end', reach: dialogTo(5, false) },
  { name: 'progress-map-a', reach: progressMap('A') },
  { name: 'progress-map-b', reach: progressMap('B') },
  { name: 'progress-map-c', reach: progressMap('C') },
  { name: 'progress-map-c-all', reach: progressMap('C', async (page) => void (await page.getByRole('button', { name: /Все звуки/ }).click())) },
  {
    name: 'spot',
    reach: async (page) => {
      await progressMap('C')(page);
      await page.evaluate(() => window.__golos!.stores.flow.getState().open({ kind: 'spot', id: 'tone2' }));
      await page.getByRole('heading', { name: '2-й тон' }).waitFor();
    },
  },
  {
    name: 'diary',
    reach: async (page) => {
      await scenario('ready')(page);
      await page.evaluate(() => {
        window.__golos!.stores.ui.getState().setProgressSegment('diary');
        window.__golos!.stores.nav.getState().switchTab('progress');
      });
      await page.getByRole('heading', { name: 'Вчера', level: 2 }).waitFor();
    },
  },
  {
    name: 'diary-empty',
    reach: async (page) => {
      await scenario('dataDeleted')(page);
      await page.evaluate(() => {
        window.__golos!.stores.ui.getState().setProgressSegment('diary');
        window.__golos!.stores.nav.getState().switchTab('progress');
      });
      await page.getByRole('heading', { name: 'Дневник пуст' }).waitFor();
    },
  },
  {
    name: 'chat',
    reach: async (page) => {
      await scenario('ready')(page);
      await page.evaluate(() => window.__golos!.stores.nav.getState().switchTab('chat'));
      await page.getByRole('group', { name: 'Темы для разговора' }).waitFor();
    },
  },
  {
    name: 'chat-topic',
    reach: async (page) => {
      await scenario('ready')(page);
      await page.evaluate(() => window.__golos!.stores.nav.getState().switchTab('chat'));
      await page.getByRole('button', { name: 'Аренда квартиры' }).click();
      await page.getByRole('button', { name: 'Подсказка' }).waitFor();
      await page.getByText('你想租什么样的房子').waitFor();
    },
  },
  {
    name: 'chat-ended',
    reach: async (page) => {
      await scenario('ready')(page);
      await page.evaluate(() => window.__golos!.stores.nav.getState().switchTab('chat'));
      await page.getByRole('button', { name: 'В кафе' }).click();
      await page.getByRole('button', { name: 'Закончить' }).click();
      await page.getByRole('button', { name: 'Начать новый разговор' }).waitFor();
    },
  },
  { name: 'profile', reach: profile() },
  { name: 'profile-voice', reach: profile({ screen: 'profile.voice' }) },
  { name: 'profile-voice-none', reach: profile({ scenario: 'cloneNone', screen: 'profile.voice' }) },
  { name: 'profile-goal', reach: profile({ screen: 'profile.goal' }) },
  {
    name: 'profile-delete-confirm',
    reach: profile({
      screen: 'profile.voice',
      after: async (page) => {
        await page.getByRole('button', { name: 'Удалить голос' }).click();
        await page.getByRole('dialog').waitFor();
      },
    }),
  },
];
