import { test, expect, type Page } from '@playwright/test';
import { phraseById } from '../src/data/phrases';
import { screensToCheck } from './screens';

test.use({ reducedMotion: 'reduce' });

/** Pinyin mit Tonzeichen (Spec 2.1, Prinzip 1: Lösung erst nach dem eigenen Versuch). */
const TONE_MARK = /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/;
/**
 * Spec 2.1, Prinzip 4 und Anti-Ziele: keine Serien, Streaks, Punkte, kein Lob-Feuerwerk.
 * Wörter aus dem Brief (`серия|стрик|очк(и|ов)|ура|молодец`), aber am Wortanfang verankert und «ура» als ganzes Wort:
 * Sonst treffen «температура» (Beispieltext «Кажется, у меня температура») oder «точки» fälschlich.
 */
const FORBIDDEN = /(?<![а-яё])(серия|стрик|очк(и|ов)|ура(?![а-яё])|молодец)/i;
/** Schritte vor `analysis` (neue Phrase) bzw. `reveal` (Wiederholung). */
const BEFORE_ATTEMPT = ['context', 'listen', 'speak'];
/** Diese Sitzungs-Screens müssen die Prüfung auf verdecktes Pinyin tatsächlich auslösen. */
const PRE_ATTEMPT_SCREENS = ['session-context', 'session-listen', 'session-speak-review', 'session-unrecognized', 'session-mic-denied'];

/** Ein Knopf, der Klon-Audio abspielt: Name «Клон»/«Образец» oder endet auf das Label «клон»/«образец». */
const CLONE_AUDIO = /^(клон|образец)$|[\s·](клон|образец)$/i;
const MIC = /^(Записать|Остановить запись|Обрабатываем запись)$/;
/**
 * In der Sitzung ist der Mittelknopf der Leiste der einzige Hauptknopf: Mikrofon, wenn gesprochen werden soll,
 * sonst Hören bzw. Weiter (Variante C). Dort zählt er als das Mikrofon neben «Клон».
 */
const SESSION_CENTER = /^(Записать|Остановить запись|Обрабатываем запись|Послушать|Звучит фраза|Дальше|Следующая фраза|Завершить)$/;
/**
 * Screens, auf denen Klon-Audio laut Spec bewusst ohne Mikrofon steht. Der Bedien-Knopf «Клон» der Leiste
 * gehört nie dazu: Er wird auf jedem Screen mit dem Mikrofon geprüft.
 * - spot: Analyse einer Stelle (Spec 6.7) zeigt Minimalpaare nur zum Hören; geübt wird über «Потренировать».
 * - profile-voice, profile-delete-confirm: Hörprobe des Klons in den Einstellungen (Spec 6.8), kein Lernschritt.
 */
const CLONE_WITHOUT_MIC: Record<string, string> = {
  spot: 'Minimalpaare zum Hören, Training über «Потренировать» (Spec 6.7)',
  'profile-voice': 'Hörprobe des Klons in den Einstellungen (Spec 6.8)',
  'profile-delete-confirm': 'derselbe Screen «Голос и приватность» mit offenem Bestätigungs-Sheet',
};

/** Sichtbare Texte (nur im offenen Ablauf, falls einer offen ist), die `pattern` treffen. */
function visibleTextMatching(page: Page, pattern: RegExp): Promise<string[]> {
  return page.evaluate((src) => {
    const re = new RegExp(src);
    const root = document.querySelector('[data-testid=flow-host]') ?? document.body;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const hits: string[] = [];
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const text = n.textContent ?? '';
      const el = n.parentElement;
      if (!el || !re.test(text)) continue;
      // Verdeckte Teile stehen unscharf und für Screenreader verborgen an ihrem Platz: nicht lesbar.
      if (el.closest('[data-veiled]')) continue;
      const visible =
        el.getClientRects().length > 0 && el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
      if (visible) hits.push(text.trim().slice(0, 60));
    }
    return hits;
  }, pattern.source);
}

async function visibleNames(page: Page, pattern: RegExp): Promise<string[]> {
  const loc = page.getByRole('button', { name: pattern });
  const names: string[] = [];
  for (const b of await loc.all()) {
    if (await b.isVisible()) names.push((await b.getAttribute('aria-label')) ?? (await b.innerText()).trim());
  }
  return names;
}

for (const s of screensToCheck) {
  test(`principles: ${s.name}`, async ({ page }, info) => {
    test.skip(info.project.name !== 'iphone-390-chromium', 'Prinzipien werden im Projekt iphone-390-chromium geprüft');
    await s.reach(page);
    await page.waitForTimeout(200);

    // 1 · Vor dem ersten eigenen Versuch: kein Pinyin mit Tonzeichen, bei neuen Phrasen keine Übersetzung.
    const session = await page.evaluate(() => {
      const flow = window.__golos!.stores.flow.getState().flow;
      return flow?.kind === 'session' ? (window.__golos!.session!.item() ?? null) : null;
    });
    const onStage = await page.getByText(/^Фраза \d+ \/ \d+$/).isVisible();
    const preAttempt = !!session && onStage && BEFORE_ATTEMPT.includes(session.step);
    if (PRE_ATTEMPT_SCREENS.includes(s.name)) expect(preAttempt, 'Screen liegt vor dem ersten Versuch').toBe(true);
    if (preAttempt) {
      expect(await visibleTextMatching(page, TONE_MARK), 'Pinyin vor dem ersten Versuch').toEqual([]);
      if (session!.kind === 'new') {
        expect(await visibleTextMatching(page, new RegExp(phraseById(session!.phraseId).ru.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))), 'Übersetzung vor dem ersten Versuch').toEqual([]);
      }
    }

    // 2 · Wo «Клон» steht, ist das Mikrofon sichtbar.
    const clone = await visibleNames(page, CLONE_AUDIO);
    const barClone = clone.filter((n) => /^(клон|образец)$/i.test(n));
    const mic = await visibleNames(page, session && onStage ? SESSION_CENTER : MIC);
    if (barClone.length > 0 || (clone.length > 0 && !(s.name in CLONE_WITHOUT_MIC))) {
      expect(mic, `Mikrofon neben ${clone.join(', ')}`).not.toEqual([]);
    }

    // 3 · Keine Serien, Streaks, Punkte, kein Lob-Feuerwerk (Text und Bedienhilfen-Labels).
    const words = await page.evaluate((src) => {
      const re = new RegExp(src, 'i');
      const texts = [document.body.innerText, ...[...document.querySelectorAll('[aria-label]')].map((e) => e.getAttribute('aria-label') ?? '')];
      return texts.flatMap((x) => x.split('\n')).filter((line) => re.test(line)).map((line) => line.trim().slice(0, 80));
    }, FORBIDDEN.source);
    expect(words, 'verbotene Wörter').toEqual([]);

    // 4 · Vollbild-Abläufe: Das Dock ist inert und nicht fokussierbar; auf Tab-Screens bleibt es bedienbar.
    const dock = await page.evaluate(() => {
      const nav = document.querySelector('[role=tablist]');
      if (!nav) return null;
      const tabs = [...nav.querySelectorAll<HTMLElement>('[role=tab]')];
      const focusable = tabs.filter((tab) => {
        tab.focus();
        return document.activeElement === tab;
      }).length;
      (document.activeElement as HTMLElement | null)?.blur();
      return { inert: !!nav.closest('[inert]'), focusable, tabs: tabs.length };
    });
    const flowOpen = await page.locator('[data-testid=flow-host]').count();
    if (flowOpen > 0) {
      expect(dock === null || (dock.inert && dock.focusable === 0), 'Dock im Vollbild-Ablauf inert').toBe(true);
    } else if (dock) {
      expect(dock.inert, 'Dock auf Tab-Screen bedienbar').toBe(false);
      expect(dock.focusable).toBe(dock.tabs);
    }
  });
}
