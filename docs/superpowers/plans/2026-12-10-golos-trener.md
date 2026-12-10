# golos v2 – Sprechtrainer: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Den bestehenden Web-Prototyp (Vorlese-App) auf dem Branch `trener` zum durchklickbaren Sprechtrainer für Chinesisch umbauen. Er bekommt echten Ton, alle Abläufe 6.1–6.10 der Spec und wird unter https://dsgngee.github.io/golos/v2/ veröffentlicht.

**Architecture:**
- Gleiche Basis wie bisher: Vite + React SPA, Zustand-Stores, eigener Stack pro Tab, Tokens als CSS-Variablen.
- Neu ist die **Lernlogik als reine Funktionen**: Wiederholungsplan (`schedule.ts`), Sitzungsablauf (`machine.ts`), Prototyp-Uhr. Die Funktionen sind ohne UI testbar, die Stores rufen sie nur auf.
- Vollbild-Abläufe (Sitzung, passive Wiederholung, Dialog, Analyse einer Stelle, Material hinzufügen) laufen über einen `flow`-Store über dem Dock, nicht über die Tab-Stacks.
- **Ton** kapseln zwei Dienste in `src/audio/`: Sprachausgabe über die Web Speech API und Mikrofon über `getUserMedia` mit MediaRecorder. Komponenten sprechen nur mit diesen Diensten, Tests mocken sie.

**Tech Stack:**
- Node 24, Vite, React 19, TypeScript, Zustand 5
- CSS Modules
- Vitest + Testing Library (jsdom)
- Playwright + `@axe-core/playwright`
- `gh-pages`

**Spec:** `docs/superpowers/specs/2026-12-10-golos-trener-design.md` (freigegeben 2026-12-10). Executors lesen Spec **und** Plan. Referenz-Entwürfe: `docs/design/mockups/v2/*.html`. Look-Grundlage bleibt `docs/design/mockups/studiya-player-v2.html`.

## Global Constraints

- **Branch `trener`.** Commit nach jeder Aufgabe. Commit-Messages enden mit `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. `tsconfig.tsbuildinfo` nie committen.
- **Oberfläche ausschließlich Russisch, Anrede «вы».**
  - Alle UI-Texte stehen in `src/content/ru.ts` (Objekt `t`), keine kyrillischen Literale in `src/app`, `src/ui`, `src/features`. Das prüft `conventions.test.ts`.
  - Chinesische und russische Lerninhalte liegen in `src/data/*`.
- **Keine Hex-Werte in `*.module.css`**, Farben nur über CSS-Variablen aus `src/design/tokens.ts`. Für Tönungen wird `color-mix(in srgb, var(--accent) 12%, transparent)` verwendet.
- **Ein Akzent:** Orange nur für Mikrofon, Fortschritt, aktuellen Schritt, schwierige Stellen und kleine Status-Labels. Nie für „falsch“, nie dekorativ.
- **Schriften:**
  - Onest und JetBrains Mono wie bisher.
  - Neu: **Noto Sans SC 400/500** für Hanzi (`--font-cjk`).
  - Pinyin in Onest, falls der Musterblock (Task 6) alle Tonzeichen sauber zeigt, sonst Fallback-Schrift gemäß Spec 4.1.
- **Kontrast** WCAG AA in hell, dunkel und Nacht. **Touch-Ziele ≥ 44 × 44 px**, auch beim Variantenschalter: sichtbar 26 px, Tippfläche 44 px. Russische `aria-label` an Icon-Buttons. `prefers-reduced-motion` respektieren. **Keine Information nur über Farbe.**
- **Prinzipien (Spec 2.1), überall prüfbar:**
  - Pinyin und Übersetzung erst nach dem ersten eigenen Versuch.
  - Wo «Клон» steht, ist das Mikrofon sichtbar.
  - Keine Serien, Streaks, Punkte für die Aussprache, kein Konfetti, kein Maskottchen.
- **Bewertung** nur in drei Stufen (Spec 4.3). Prozent gibt es nur bei «Готовность к HSK N».
- **Labels:** Jedes Klon-Audio zeigt «клон». Ohne Klon steht dort «образец», beim Gesprächspartner «собеседник».
- **Prototyp-Elemente** (Variantenschalter, `PrototypeHint`, Prototyp-Menü) sind gestrichelt 1,5 px in `--muted`, JetBrains Mono, ohne Orange. Die App selbst verwendet nie gestrichelte Ränder.
- **Persistenz:** `localStorage` über `safeStorage`, Schlüssel-Präfix **`golos-v2-`**. Audio wird nie gespeichert.
- **Viewports** 375–430 px im Safari-Tab. Ab 501 px iPhone-Rahmen mit Prototyp-Panel daneben.
- **Hosting:** `base: './'`, Hash-Routing. Deploy nur in den Ordner `v2/` von `gh-pages`, der Rest bleibt unangetastet.
- **Styleguide bleibt synchron:** Jede Aufgabe mit neuem wiederverwendbarem Baustein ergänzt ihn auf der Styleguide-Seite.
- **E2E:** Jede UI-Aufgabe trägt ihre Screens in `e2e/screens.ts` ein (Name + `reach`). Die Qualitätssuite in Task 18 prüft alle.
- **Skills:** `ui-ux-pro-max` bei UI-Aufgaben. `avoiding-ai-website-slop` (liegt in `.claude/skills/`) für die Prüfung in Task 18.

### Abbildung Spec → Code

| Spec | Code |
|---|---|
| Grau des Gesprächspartners `#E4E1DA` | neues Token `surfaceMuted` (hell `#E4E1DA`, dunkel `#262624`, Nacht `#1A1A1A`). Darauf **nur `ink`** (Regel `ink`/`surfaceMuted` ≥ 4,5). `muted` auf dieser Fläche erreicht nur 4,1 : 1. |
| Hervorhebung der Fehlersilbe (Akzent ~12 %) | `color-mix(in srgb, var(--accent) 12%, transparent)` |
| `accent-text-on-light` für hervorgehobene Pinyin-Silbe | `--accent-text` |
| Drei Stufen ● ◐ Ring | `Level = 'ok' \| 'mid' \| 'hard'` → `LevelMark` |
| Bewertung in der Sitzung | `Grade = 'good' \| 'work' \| 'unrecognized'` → `GradeChip` |

## Review Focus

1. **Mikrofon nicht verfügbar** (Erlaubnis verweigert, kein `MediaRecorder`, Artifact-iframe):
   - Sitzung, Dialog und Onboarding bleiben bedienbar, «Клон» funktioniert, die Bühne erklärt den Zustand. Nichts hängt in „Aufnahme läuft“.
   - Tests: Task 5 (Dienst liefert `'denied'`/`'unavailable'`), Task 10 (UI-Zustand).
2. **Keine chinesische Stimme oder kein `speechSynthesis`** (Firefox, Windows ohne Sprachpaket):
   - Die Wiedergabe läuft stumm mit simulierter Dauer. Das Promise löst sich immer auf, ein dezenter Hinweis erscheint einmal pro Sitzung.
   - Tests: Task 5, Task 10.
3. **Sitzung mitten drin verlassen oder Seite neu laden:**
   - Der Fortschritt (erledigte Phrasen, Plan) bleibt.
   - Die aktuelle Phrase startet beim Neuladen wieder bei Schritt 1.
   - Blob-URLs sind weg: «Я» ist dann deaktiviert, das Tagebuch blendet fehlende Aufnahmen aus, statt abzustürzen.
   - Tests: Task 4 (Store), Task 10 (UI), Task 16 (Tagebuch).
4. **Prototyp-Uhr springt** (mehrfach «Следующий день», ausgelassene Tage, alles erledigt, keine neuen Phrasen mehr):
   - «Сегодня» zeigt einen konsistenten Zustand: richtige Anzahl fälliger Wiederholungen, «На сегодня всё», Begrüßung nach Pause.
   - Kein negativer Abstand, keine leere Sitzung, die man starten kann.
   - Tests: Task 3.
5. **Lange russische Texte und Pinyin mit Tonzeichen bei 375 px**, Hanzi bevor Noto Sans SC geladen ist:
   - Kein horizontaler Überlauf, Pinyin-Silben brechen zwischen Silben um, nie mitten in einer.
   - Tests: Task 6 (PhraseText), Task 18 (Qualitätssuite).

---

## File Structure

```
src/
  audio/        speech.ts · mic.ts · playClip.ts                      (Task 5)
  data/         types.ts · phrases.ts · courses.ts · scenarios.ts · dialogs.ts
                materials.ts · progress.ts · onboarding.ts            (Task 2)
  i18n/         format.ts (+ neue Formen, formatDue) · pinyin.ts       (Task 2)
  store/        persist.ts (Präfix) · clock.ts · study.ts · voice.ts · settings.ts
                proto.ts · clips.ts · materials.ts · flow.ts · ui.ts   (Tasks 1, 3, 4)
  features/
    session/    schedule.ts · machine.ts · SessionFlow.tsx · Stage.tsx · BottomBar.tsx
                AnalysisPanel.tsx · CorrectionPanel.tsx · SessionSummary.tsx · useRecorder.ts
    today/      TodayScreen.tsx
    listen/     ListenFlow.tsx
    course/     CourseHome.tsx · LessonsScreen.tsx · ScenarioScreen.tsx · MaterialScreen.tsx · AddMaterialFlow.tsx
    dialog/     DialogFlow.tsx
    progress/   ProgressScreen.tsx · PronunciationMap.tsx · SpotFlow.tsx · Diary.tsx
    onboarding/ OnboardingFlow.tsx · steps.tsx
    profile/    ProfileScreen.tsx · VoicePrivacyScreen.tsx · GoalScreen.tsx · PrototypeMenu.tsx
    styleguide/ Styleguide.tsx
  ui/           neu: ToneCurve · GradeChip · LevelMark · CloneTag · VariantSwitch · StepBar
                ProgressRing · PhraseText · MicButton · Bubble   (je .tsx + .module.css)
  app/          navigation.ts · screens.tsx · MainShell.tsx · FlowHost.tsx · scenarios.ts · devHooks.ts
scripts/        deploy-pages.mjs (nur v2/)
e2e/            helpers.ts · screens.ts · <bereich>.spec.ts · quality.spec.ts
```

Tests liegen neben der Datei (`*.test.ts(x)`), E2E-Tests in `e2e/`.

---

### Task 1: Aufräumen, neue Navigation, eigener Speicher-Präfix

Das Alte kommt weg, die App startet mit 4 leeren Tabs. Alle Tests sind grün.

**Files:**
- Delete:
  - `src/features/create/`, `src/features/library/`, `src/features/player/` außer `NightPlayer.module.css` (wird nach `src/features/listen/ListenFlow.module.css` verschoben, Inhalt bleibt vorerst)
  - `src/features/voice/` außer `LevelMeter.*`, der nach `src/ui/LevelMeter.*` wandert
  - `src/store/library.ts`, `player.ts`, `generation.ts` samt Tests
  - `src/data/seed.ts`, `samples.ts`, `sessions.ts`, `phrases.ts` samt Tests
  - `src/ui/Cover.*`, `RecordingRow.*`, `SkipButton.*`
  - alle `e2e/*.spec.ts` außer `quality.spec.ts`, `smoke.spec.ts`
- Modify:
  - `src/store/persist.ts` (Präfix)
  - `src/app/navigation.ts`, `screens.tsx`, `MainShell.tsx`, `scenarios.ts` (vorerst nur `reset`), `devHooks.ts`, `App.tsx`
  - `src/ui/TabBar.tsx`, `src/ui/icons.tsx`
  - `src/features/styleguide/Styleguide.tsx` (Vorschauen gelöschter Bausteine entfernen)
  - `src/features/profile/ProfileScreen.tsx` (nur Titel + `PrototypeMenu`)
  - `src/content/ru.ts` (alte Texte raus, Tabs neu)
  - `e2e/helpers.ts`, `e2e/screens.ts` (leeren)
  - `index.html` (Noto Sans SC laden: `family=Noto+Sans+SC:wght@400;500`)
- Create: `src/features/today/TodayScreen.tsx`, `src/features/course/CourseHome.tsx`, `src/features/progress/ProgressScreen.tsx` (je nur Titel)
- Test: `src/store/persist.test.ts`, `src/app/navigation.test.ts`, `src/app/MainShell.test.tsx`, `src/ui/TabBar.test.tsx`

**Interfaces:**
- Produces:
  - `storageKey(store: string): string` → `golos-v2-${store}`
  - `type TabId = 'today' | 'course' | 'progress' | 'profile'`, `TABS: readonly TabId[]` in dieser Reihenfolge
  - `type ScreenName = 'today.home' | 'course.home' | 'course.lessons' | 'course.scenario' | 'course.material' | 'progress.home' | 'profile.home' | 'profile.voice' | 'profile.goal'`. Die Screens kommen in späteren Tasks; bis dahin zeigt `screens.tsx` für noch fehlende Namen einen leeren Platzhalter.
  - `useNav` wie bisher (`switchTab`, `push`, `pop`, `popToRoot`, `reset`), Start-Tab `'today'`
  - Icons neu: `'today'`, `'course'`, `'progress'`, `'hint'`, `'replay'` (Linien, Strich 1,6). `'library'` entfällt.
  - `t.tabs = { label: 'Разделы', today: 'Сегодня', course: 'Курс', progress: 'Прогресс', profile: 'Профиль' }`

- [ ] **Step 1: Tests anpassen (sollen fehlschlagen)**
  - `persist.test.ts`: `expect(storageKey('study')).toBe('golos-v2-study')`
  - `navigation.test.ts`: `expect(TABS).toEqual(['today','course','progress','profile'])`; nach `reset()` ist `tab === 'today'` und `stacks.today[0].name === 'today.home'`
  - `TabBar.test.tsx`: vier Tabs mit den Namen aus `t.tabs` in dieser Reihenfolge
- [ ] **Step 2:** `npm test` → FAIL in den drei Dateien
- [ ] **Step 3: Löschen, umstellen, Platzhalter-Screens anlegen** (Dateien oben). `MainShell` rendert Tab-Stacks, `TabBar`, `Banner`, sonst nichts.
- [ ] **Step 4:** `npm test` → PASS. `npm run build` → ohne Fehler. `npx playwright test e2e/smoke.spec.ts --project=desktop` → PASS. Die Smoke-Erwartung lautet jetzt: Tab «Сегодня» sichtbar nach `runScenario('reset')` und Überspringen des Onboardings. Bis Task 7 überspringt `App` das Onboarding immer.
- [ ] **Step 5: Commit** `chore: Vorlese-App entfernt, Navigation des Sprechtrainers`

---

### Task 2: Datenmodell, Lerninhalte und Pinyin-Prüfung

**Files:**
- Create: `src/data/types.ts` (neu), `phrases.ts`, `courses.ts`, `scenarios.ts`, `dialogs.ts`, `materials.ts`, `progress.ts`, `onboarding.ts`, `src/i18n/pinyin.ts`
- Modify: `src/i18n/format.ts`
- Test: `src/data/content.test.ts`, `src/i18n/pinyin.test.ts`, `src/i18n/format.test.ts`

**Interfaces:**
- Produces (`src/data/types.ts`):
  ```ts
  export type Tone = 1 | 2 | 3 | 4 | 5;                 // 5 = neutral
  export type Grade = 'good' | 'work' | 'unrecognized';
  export type Level = 'ok' | 'mid' | 'hard';
  export type Dimension = 'tone' | 'sound' | 'rhythm' | 'intonation' | 'fluency' | 'completeness';
  export type GoalId = 'hsk' | 'move' | 'work' | 'daily';
  export type HskLevel = 1 | 2 | 3;
  export interface Syllable { py: string; tone: Tone; spoken?: Tone }   // spoken = gesprochener Ton bei Sandhi
  export interface Focus { syllable: number; kind: 'tone' | 'sound'; text: string; pair?: [string, string] }
  export interface Attempt { grade: 'good' | 'work'; focus?: Focus; userTones?: Tone[]; details: Record<Exclude<Dimension,'tone'>, Level> }
  export interface Phrase { id: string; hanzi: string; syllables: Syllable[]; ru: string; situation: string; hsk: HskLevel; attempts?: [Attempt, Attempt] }
  export interface Lesson { title: string; phraseIds: string[] }
  export interface Course { id: GoalId; title: string; lessons: Lesson[] }       // genau 12 Lektionen
  export interface Scenario { id: string; title: string; description: string; phraseIds: string[]; dialogId?: string }
  export interface Line { hanzi: string; syllables: Syllable[]; ru: string }
  export interface DialogTurn { partner: Line & { role: string }; user: Line & { cue: string; grade: 'good' | 'work'; focus?: Focus } }
  export interface Dialog { id: string; scenarioId: string; title: string; turns: DialogTurn[] }   // genau 5 Wechsel
  export interface Material { id: string; title: string; lang: 'zh' | 'ru'; phraseIds: string[] }
  export interface Spot { id: string; kind: 'tone' | 'sound'; label: string; tone?: Tone; sound?: string; level: Level; example: Line; highlight: number; attempts: number; phraseIds: string[]; pair: [string, string]; explanation: string }
  export interface DiarySeed { phraseId: string; daysAgoFirst: number; daysAgoLast: number }
  ```
- Produces (Daten):
  - `phrases: Phrase[]`, `phraseById(id): Phrase`
  - `courses: Record<GoalId, Course>`
  - `scenarios: Scenario[]`
  - `dialogs: Dialog[]`
  - `seedMaterials: Material[]`, `sampleTextZh`, `sampleTextRu`, `samplePhrasesZh: string[]`, `samplePhrasesRu: string[]` (Phrasen-IDs für den Ablauf „Hinzufügen“)
  - `toneLevels: Record<1|2|3|4, Level>`, `soundGrid: { sound: string; level: Level }[]`, `spots: Spot[]`
  - `readinessByLevel: Record<HskLevel, number>` = `{ 1: 85, 2: 60, 3: 30 }`
  - `diarySeed: DiarySeed[]`
  - `onboardingReadText: string`
  - `BANK_PHRASE_ID = 'bank-card'`
- Produces (`src/i18n/pinyin.ts`):
  - `toneOf(py: string): Tone`: liest den Ton aus dem Tonzeichen, ohne Zeichen = 5
  - `isCjk(ch: string): boolean`
  - `hanziCount(s: string): number`: zählt nur CJK-Zeichen, keine Satzzeichen
- Produces (`format.ts`):
  - `FORMS.phrase = ['фраза','фразы','фраз']`, `FORMS.repetition = ['повторение','повторения','повторений']`, `FORMS.attempt = ['попытка','попытки','попыток']`, `FORMS.day = ['день','дня','дней']`
  - `formatDue(days: number): string` → `0:'сегодня'`, `1:'завтра'`, `3:'через 3 дня'`, `7:'через неделю'`, `14:'через 2 недели'`, `30:'через месяц'`, `90:'через 3 месяца'`, sonst `через ${n} ${plural(n, FORMS.day)}`
  - `formatWeekdayDate(d: Date): string` → `'чт, 10 дек'` (ohne Punkt, Kleinbuchstaben)

**Inhaltliche Vorgaben** (Spec 7). Claude schreibt die Inhalte selbst. Alles muss sprachlich korrekt sein.
- **24 Phrasen** im Kurs «Переезд в Китай»:
  - Lektionen 1–3 mit je 4 Phrasen (gelernt im Startzustand)
  - Lektion 4 «В банке» mit 6 Phrasen, darunter `bank-card`: 我想办一张银行卡, `wǒ xiǎng bàn yì zhāng yínháng kǎ`, «Я хочу оформить банковскую карту.», Situation «В банке · открыть счёт»
    - Versuch 1: `work`, Focus auf Silbe 6 (`háng`), `kind: 'tone'`, Text «háng — тон должен идти вверх, а у вас он падает», `pair: ['háng','hàng']`
    - Versuch 2: `good`
  - Lektion 5 «Аренда квартиры» mit 6 Phrasen
  - Lektionen 6–12 nur Titel
  - Mindestens **2 Phrasen** haben bei Versuch 2 `work`, damit der Pfad «Вернёмся к этой фразе завтра» vorkommt.
- **Kurse** für `hsk`, `work`, `daily`: je Titel und 12 Lektionstitel. Lektion 4 verweist auf die Phrasen von «В банке», Lektion 5 auf «Аренда квартиры».
- **Szenarien:**
  - `bank`, `apartment`, `doctor`, `interview`, `hsk1`, `hsk2`, `hsk3` in dieser Reihenfolge
  - Mit Phrasen: `bank`, `apartment`, `hsk1` (alle Phrasen mit `hsk: 1`), `hsk2` (alle mit `hsk: 2`)
  - Ohne Phrasen: `doctor`, `interview`, `hsk3`. Deren Screen zeigt den Hinweis aus Task 12.
  - `bank.dialogId = 'bank'`
- **Dialog `bank`:** 5 Wechsel. Wechsel 2: Partner 好的，请出示您的护照。, Nutzer-Stichwort «Вот, пожалуйста». Wechsel 1 bis 5 mit `grade` gemischt (mindestens einmal `work`).
- **Materialien:** `numbers` «Конспект „Числа и деньги“», `lang: 'zh'`, 6 eigene Phrasen. Dazu Beispiel-Texte zh und ru mit je 4 Phrasen. Diese Phrasen haben kein `attempts`, die Sitzung behandelt sie wie Task 9 beschrieben.
- **Pinyin-Konvention** (Spec 7):
  - Tonänderungen bei 一 und 不 notiert (`yì zhāng`, `yí gè`, `bú shì`), die Änderung beim 3. Ton nicht (`nǐ hǎo`).
  - Bei 3-3-Folgen trägt die erste Silbe `spoken: 2`.
- **Fortschritt:**
  - 4 Spots: `tone2` (hard, Beispiel `bank-card`, highlight 6), `sound-r` (hard), `sound-q` (hard), `tone3-sandhi` (mid)
  - `toneLevels = { 1:'ok', 2:'hard', 3:'mid', 4:'ok' }`
  - `soundGrid` mit 12 Lauten: zh ch sh r j q x ü z c e -ng (Stufen wie in `v2/fortschritt-karte.html`)
- `diarySeed`: 5 Einträge über die letzten 5 Tage für Phrasen aus Lektion 1–4, darunter `bank-card`.

- [ ] **Step 1: `pinyin.test.ts` schreiben**
  - `toneOf('háng')` = 2, `toneOf('kǎ')` = 3, `toneOf('de')` = 5, `toneOf('lǜ')` = 4, `toneOf('nǚ')` = 3
  - `hanziCount('你好，我叫…')` = 3
- [ ] **Step 2: `content.test.ts` schreiben**, gilt für alle Phrasen und Dialog-Zeilen:
  - `hanziCount(p.hanzi) === p.syllables.length`
  - jede Silbe: `toneOf(s.py) === s.tone`
  - `spoken` nur bei `tone === 3` gesetzt, und dann `spoken === 2`
  - `attempts?.[*].focus.syllable < syllables.length`
  - `attempts?.[*].userTones?.length === syllables.length`
  - alle `phraseIds` in Kursen, Szenarien, Materialien und Spots existieren
  - jeder Kurs hat 12 Lektionen
  - `dialogs[0].turns.length === 5`
  - die Phrasen-IDs sind eindeutig
  - `phraseById('bank-card').attempts[0].focus.syllable === 6`
- [ ] **Step 3: `format.test.ts` ergänzen:** `formatDue` für 0, 1, 3, 7, 14, 30, 90, 5 und `formatWeekdayDate(new Date(2026,11,10))` = `'чт, 10 дек'`
- [ ] **Step 4:** `npm test` → FAIL
- [ ] **Step 5:** Typen, `pinyin.ts` und `format.ts` umsetzen, dann die Inhalte schreiben
- [ ] **Step 6:** `npm test` → PASS
- [ ] **Step 7: Commit** `feat: Datenmodell und chinesische Lerninhalte mit Pinyin-Prüfung`

---

### Task 3: Prototyp-Uhr, Wiederholungsplan, Lernstand

**Files:**
- Create: `src/store/clock.ts`, `src/features/session/schedule.ts`, `src/store/study.ts`
- Test: `src/store/clock.test.ts`, `src/features/session/schedule.test.ts`, `src/store/study.test.ts`

**Interfaces:**
- Consumes: Daten und Typen aus Task 2.
- Produces (`clock.ts`, persistiert als `clock`):
  - `useClock` mit `offsetDays: number`, `nextDay(): void`, `reset(): void`
  - `today(): string`: ISO-Tag `YYYY-MM-DD` der Prototyp-Uhr, lokale Zeit
  - `todayDate(): Date`, `addDays(day: string, n: number): string`, `diffDays(a: string, b: string): number`
- Produces (`schedule.ts`, rein):
  - `INTERVALS_DAYS = [1, 3, 7, 14, 30, 90] as const`
  - `interface ReviewState { stage: number; due: string }`
  - `nextReview(prev: ReviewState | undefined, finalGrade: 'good' | 'work', today: string): ReviewState`
  - `dueIds(review: Record<string, ReviewState>, today: string): string[]` (sortiert nach `due`, dann ID)
  - `NEW_PER_SESSION = 6`, `EXTRA_NEW = 5`
  - `type ItemKind = 'new' | 'review'`, `interface QueueItem { phraseId: string; kind: ItemKind }`
  - `composeToday(input: { review: Record<string, ReviewState>; learned: string[]; course: Course; lessonIndex: number; today: string; offline: boolean; extra?: boolean }): QueueItem[]`
- Produces (`study.ts`, Hook `useStudy`, persistiert als `study`):
  - Daten: `goal: GoalId`, `level: HskLevel`, `lessonIndex: number` (0-basiert), `review: Record<string, ReviewState>`, `learned: string[]`, `lastActiveDay: string | null`, `diarySeedCleared: boolean`
  - `session: null | { day: string; queue: QueueItem[]; done: number; extra: boolean }`
  - Aktionen:
    - `seedExperienced(today: string, goal?: GoalId, level?: HskLevel): void`
    - `startToday(extra?: boolean): void`: baut `session` über `composeToday`, wenn keine Sitzung für `today()` existiert
    - `startPractice(queue: QueueItem[]): void`
    - `completeItem(phraseId: string, finalGrade: 'good' | 'work'): void`: aktualisiert `review` und `learned`, `done += 1`, `lastActiveDay = today()`
    - `endSession(): void`, `setGoal(g)`, `setLevel(l)`, `clearDiarySeed()`, `reset()`
  - Selektoren:
    - `todayStatus(s, today): { kind: 'fresh' | 'inProgress' | 'done'; newCount: number; reviewCount: number; done: number; total: number; nextDue: string | null }`
    - `isMissedDay(s, today): boolean`: `lastActiveDay` liegt mindestens 2 Tage zurück

**Regeln (Spec 6.3):**
- `nextReview`: `good` → `stage = prev ? min(prev.stage+1, 5) : 0`. `work` → `stage = 0`. `due = addDays(today, INTERVALS_DAYS[stage])`.
- `composeToday`:
  - Zuerst alle fälligen Wiederholungen als `review`.
  - Dann `NEW_PER_SESSION` (bei `extra`: `EXTRA_NEW`, ohne Wiederholungen) noch nicht gelernte Phrasen ab Lektion `lessonIndex` als `new`, über die folgenden Lektionen hinweg.
  - Bei `offline` gibt es keine neuen Phrasen.
- `seedExperienced`:
  - `lessonIndex = 3`, Lektionen 1–3 gelernt (12 Phrasen)
  - Termine so, dass **genau 4** heute fällig sind, die anderen in 1–6 Tagen
  - `lastActiveDay = addDays(today, -1)`, `session = null`
  - Ergibt am Starttag «6 новых · 4 повторения».

- [ ] **Step 1: `schedule.test.ts`**
  - `nextReview(undefined,'good','2026-12-10')` → `{stage:0, due:'2026-12-11'}`
  - `nextReview({stage:0,…},'good',…)` → `stage:1`, `due` + 3 Tage
  - `nextReview({stage:5,…},'good',…)` → `stage:5`, + 90 Tage
  - `nextReview({stage:3,…},'work',…)` → `stage:0`, + 1 Tag
  - `composeToday` mit 4 fälligen und frischem Kurs → 4 `review` vor 6 `new`
  - mit `offline:true` → nur `review`
  - mit `extra:true` → 5 `new`, keine `review`
  - wenn keine ungelernten Phrasen mehr übrig sind → nur `review`
  - `dueIds` mit Terminen in der Vergangenheit (übersprungene Tage) liefert sie mit
- [ ] **Step 2: `clock.test.ts`**
  - `nextDay()` zweimal → `today()` = echtes Datum + 2
  - `addDays('2026-12-31', 1)` = `'2027-01-01'`
  - `diffDays('2026-12-12','2026-12-10')` = 2
- [ ] **Step 3: `study.test.ts`**
  - nach `seedExperienced(d)`: `todayStatus` = `{kind:'fresh', newCount:6, reviewCount:4, total:10, done:0}`
  - `startToday()` + 10× `completeItem` → `kind:'done'`, `nextDue` = frühester künftiger Termin
  - `clock.nextDay()` danach → die gestern neu gelernten Phrasen mit `good` sind fällig (Spec 6.3: echter Ablauf)
  - `isMissedDay` nach 3× `nextDay()` ohne Aktivität → `true`, nach `completeItem` → `false`
  - `startToday()` zweimal am selben Tag → `session` bleibt dieselbe (kein Neuaufbau, Review Focus 3)
  - persistierter Zustand mit `session` übersteht `useStudy.persist.rehydrate()`
- [ ] **Step 4:** `npm test` → FAIL
- [ ] **Step 5:** umsetzen
- [ ] **Step 6:** `npm test` → PASS
- [ ] **Step 7: Commit** `feat: Prototyp-Uhr, Wiederholungsplan und Lernstand`

---

### Task 4: Stimme, Einstellungen, Prototyp-Zustände, Szenarien und Menü

**Files:**
- Modify: `src/store/voice.ts` (neu geschrieben), `src/store/settings.ts`, `src/app/scenarios.ts`, `src/app/devHooks.ts`, `src/features/profile/PrototypeMenu.tsx`, `src/app/PrototypePanel.tsx`
- Create: `src/store/proto.ts`, `src/store/clips.ts`, `src/store/materials.ts`, `src/store/flow.ts`
- Test: `src/store/voice.test.ts`, `src/store/proto.test.ts`, `src/store/clips.test.ts`, `src/app/scenarios.test.ts`, `src/features/profile/PrototypeMenu.test.tsx`

**Interfaces:**
- Produces (`voice.ts`, persistiert):
  - `type OnboardingStep = 'welcome' | 'goal' | 'level' | 'consent' | 'record' | 'creating' | 'ready'`
  - Daten: `onboardingDone`, `step: OnboardingStep`, `clone: 'none' | 'creating' | 'ready'`, `consent: boolean`, `createdAt: string | null`, `rerecord: boolean`
  - Aktionen: `setStep`, `giveConsent()`, `startCreating()`, `finishCreating(now?)`, `completeOnboarding()`, `startRerecord()` (setzt `rerecord`, `step='record'`), `deleteVoice()`, `reset()`
  - `voiceLabel(clone): 'clone' | 'sample'`
- Produces (`settings.ts`):
  - `SettingsData = { theme: ThemeSetting; sampleRate: 'slow' | 'normal'; reminder: boolean; reminderTime: string }`
  - Standard: `light`, `normal`, `true`, `'20:00'`
- Produces (`proto.ts`, persistiert nur `variants`):
  - `type VariantKey = 'progressMap'`, `VARIANTS: Record<VariantKey, readonly string[]> = { progressMap: ['A','B','C'] }`
  - `variants: Record<VariantKey, string>` (Standard `progressMap: 'C'`), `setVariant(k, v)`, `useVariant(k): string`
  - Erzwungene Zustände (nicht persistiert): `micDenied`, `recordError`, `forceUnrecognized`, `offline` (je boolean), `setForced(k, v)`, `clearForced()`
- Produces (`clips.ts`, nicht persistiert):
  - `interface Clip { id: string; phraseId: string; url: string; durationMs: number; day: string; at: number }`
  - `add(c: Omit<Clip,'id'>): string`, `forPhrase(id): Clip[]`, `clearAll()` (ruft `URL.revokeObjectURL` für jede URL)
- Produces (`materials.ts`, persistiert):
  - `added: Material[]`, `add(m: Material)`, `reset()`
  - `allMaterials(): Material[]` = `seedMaterials` + `added`
- Produces (`flow.ts`, nicht persistiert):
  ```ts
  export type SessionSource = { type: 'today'; extra?: boolean } | { type: 'scenario'; id: string } | { type: 'lesson'; index: number } | { type: 'spot'; id: string } | { type: 'material'; id: string };
  export type Flow = { kind: 'session'; source: SessionSource } | { kind: 'listen' } | { kind: 'dialog'; id: string } | { kind: 'spot'; id: string } | { kind: 'addMaterial' };
  useFlow: { flow: Flow | null; open(f: Flow): void; close(): void }
  ```
- Produces (`scenarios.ts`):
  - `type ScenarioId = 'reset' | 'ready' | 'nextDay' | 'cloneNone' | 'cloneCreating' | 'micDenied' | 'recordError' | 'forceUnrecognized' | 'offline' | 'missedDay' | 'dataDeleted' | 'sessionDone'`
  - `SCENARIOS` in der Reihenfolge der Spec 6.9: `reset`, `nextDay`, `ready`, `cloneNone`, `cloneCreating`, `micDenied`, `recordError`, `forceUnrecognized`, `offline`, `missedDay`, `dataDeleted`, `sessionDone`
  - Store-Hooks: `useVoice`, `useSettings`, `useProto`, `useClips`, `useMaterials`, `useFlow`
  - `runScenario(id)`
- `PrototypeMenu`:
  - Buttons aus `SCENARIOS`, dazu die Zeile «Карта произношения» mit `SegmentedControl` A/B/C, verbunden mit `useVariant('progressMap')`
  - Stil wie bisher (gestrichelt)
- `t.prototype.scenarios`:
  - `ready: 'Всё готово'`, `nextDay: 'Следующий день'`
  - `cloneNone: 'Клон не создан'`, `cloneCreating: 'Клон создаётся'`
  - `micDenied: 'Микрофон запрещён'`, `recordError: 'Ошибка записи'`
  - `forceUnrecognized: 'Оценка «не распознано»'`
  - `offline: 'Нет сети'`, `missedDay: 'Пропущенный день'`
  - `dataDeleted: 'Данные удалены'`, `sessionDone: 'Сессия завершена'`
  - `reset: 'Сбросить всё'`
  - Zusätzlich `t.prototype.mapVariant: 'Карта произношения'`

**Szenario-Regeln:**
- `ready`: alles zurücksetzen außer Einstellungen, `voice.clone='ready'`, `onboardingDone`, `study.seedExperienced(today())`, `proto.clearForced()`, `flow.close()`
- `nextDay`: `clock.nextDay()`, sonst nichts
- `missedDay`: `ready`, dann `clock.nextDay()` dreimal
- `sessionDone`: `ready`, `startToday()`, alle Items mit `good` abschließen, `endSession()`
- `dataDeleted`: `ready`, `voice.deleteVoice()`, `clips.clearAll()`, `study.clearDiarySeed()`
- Die vier erzwungenen Zustände: `ready` + jeweils `setForced`
- `reset`: alles inkl. Einstellungen und Uhr, Varianten auf Standard

- [ ] **Step 1: Tests**
  - `scenarios.test.ts`:
    - `SCENARIOS[0]==='reset'`, `SCENARIOS[1]==='nextDay'`, `SCENARIOS[2]==='ready'`
    - nach `ready` → `todayStatus.newCount===6`
    - nach `missedDay` → `isMissedDay===true`
    - nach `dataDeleted` → `clone==='none'`, `diarySeedCleared===true`
    - nach `nextDay` ist `clock.offsetDays` um 1 höher
  - `proto.test.ts`:
    - `setVariant('progressMap','A')` und Rehydrieren → `'A'`
    - `clearForced()` setzt alle vier auf `false`
  - `clips.test.ts`: `clearAll` ruft `URL.revokeObjectURL` je Clip
  - `PrototypeMenu.test.tsx`:
    - Klick auf «Следующий день» erhöht `offsetDays`
    - Radio «B» setzt `variants.progressMap==='B'`
- [ ] **Step 2:** `npm test` → FAIL
- [ ] **Step 3:** umsetzen. `devHooks` stellt alle neuen Stores und `runScenario` bereit. `e2e/helpers.ts`: `gotoReady` nutzt `runScenario('ready')` und erwartet den Tab «Сегодня».
- [ ] **Step 4:** `npm test` → PASS
- [ ] **Step 5: Commit** `feat: Stimme, Prototyp-Zustände, Szenarien und Menü mit «Следующий день»`

---

### Task 5: Ton – Sprachausgabe und Mikrofon

**Files:**
- Create: `src/audio/speech.ts`, `src/audio/mic.ts`, `src/audio/playClip.ts`
- Modify: `src/ui/LevelMeter.tsx` (zeigt echten Pegel)
- Test: `src/audio/speech.test.ts`, `src/audio/mic.test.ts`

**Interfaces:**
- Produces (`speech.ts`):
  - `type SpeakVoice = 'clone' | 'sample' | 'partner'`
  - `speak(text: string, opts: { voice: SpeakVoice; rate: 'slow' | 'normal' }): Promise<{ silent: boolean }>`: löst **immer** auf
  - `cancelSpeech(): void`
  - `hasChineseVoice(): boolean`
  - `estimateMs(text: string): number` = `400 + 300 × hanziCount(text)`
- Regeln für `speak`:
  - Stimme = erste mit `lang` beginnend `zh-CN` (dann `zh`).
  - `partner` nimmt eine zweite chinesische Stimme, falls vorhanden, sonst dieselbe mit `pitch 1.25`.
  - `rate`: slow = 0.75, normal = 1.
  - Ohne `speechSynthesis` oder chinesische Stimme: `setTimeout(estimateMs)`, Ergebnis `{silent:true}`.
  - Sicherheitsnetz: Kommt `onend` nicht, wird nach `estimateMs × 2 + 2000` aufgelöst.
  - Stimmen laden auf iOS verzögert: `voiceschanged` einmal abwarten, höchstens 1500 ms.
- Produces (`mic.ts`):
  - `type MicError = 'denied' | 'unavailable' | 'failed'`
  - `SILENCE_PEAK = 0.04`
  - `interface MicSession { level(): number; stop(): Promise<{ url: string; durationMs: number; peak: number }>; cancel(): void }`
  - `startMic(): Promise<MicSession>`: wirft `MicError` als `Error` mit `name`. Bei `proto.micDenied` → `'denied'`, bei `proto.recordError` → `'failed'` beim `stop()`.
  - `level()`: RMS 0..1 über einen `AnalyserNode`
  - `peak`: höchster `level()`-Wert während der Aufnahme, abgefragt alle 100 ms
  - MIME: erste unterstützte aus `audio/mp4`, `audio/webm`
  - `NotAllowedError` → `'denied'`, fehlendes `mediaDevices` oder `MediaRecorder` → `'unavailable'`
- Produces (`playClip.ts`): `playClip(url: string): Promise<void>` (HTMLAudioElement, löst bei `ended` oder `error` auf)
- `LevelMeter({ level }: { level: number | null })`: `null` = Ruhe. Balkenhöhe aus `level` mit festem Muster. Unter `prefers-reduced-motion` ohne Animation.

- [ ] **Step 1: `speech.test.ts`** (jsdom, `vi.useFakeTimers`)
  - ohne `window.speechSynthesis` → `speak('你好',…)` löst nach `estimateMs('你好')` = 1000 ms mit `{silent:true}` auf
  - mit gemockter Synthese, deren `onend` nie kommt → löst nach `1000×2+2000` ms auf (Review Focus 2)
  - `partner` mit nur einer Stimme → `utterance.pitch === 1.25`
- [ ] **Step 2: `mic.test.ts`**
  - ohne `navigator.mediaDevices` → `startMic()` rejected mit `name==='unavailable'`
  - `getUserMedia` wirft `NotAllowedError` → `'denied'`
  - `proto.micDenied=true` → `'denied'`, ohne `getUserMedia` aufzurufen (Review Focus 1)
- [ ] **Step 3:** `npm test` → FAIL
- [ ] **Step 4:** umsetzen
- [ ] **Step 5:** `npm test` → PASS
- [ ] **Step 6: Commit** `feat: Sprachausgabe und Mikrofon mit Ausweichverhalten`

---

### Task 6: Neue UI-Bausteine und Styleguide

**Files:**
- Modify: `src/design/tokens.ts`, `src/design/injectTokens.ts`, `src/design/tokens.test.ts`
- Create in `src/ui/` (je `.tsx` + `.module.css`): `ToneCurve`, `GradeChip`, `LevelMark`, `CloneTag`, `VariantSwitch`, `StepBar`, `ProgressRing`, `PhraseText`, `MicButton`, `Bubble`
- Modify: `src/features/styleguide/Styleguide.tsx` (neuer Abschnitt „Sprechtrainer“ und „Prototyp-Elemente“, Pinyin-Musterblock)
- Test: `src/ui/trainer.test.tsx`, `src/features/styleguide/Styleguide.test.tsx`

**Interfaces:**
- Tokens:
  - `colorTokenNames` + `'surfaceMuted'` (Werte siehe Abbildung oben)
  - `contrastRules` + `{ fg:'ink', bg:'surfaceMuted', min:4.5 }`
  - `fontFamilies.cjk = "'Noto Sans SC', 'PingFang SC', 'Hiragino Sans GB', sans-serif"` → `--font-cjk`
- Komponenten:
  - `ToneCurve({ syllables, userTones, highlight, compact }: { syllables: Syllable[]; userTones?: Tone[]; highlight?: number; compact?: boolean })`
    - SVG. Vorbild = `spoken ?? tone` gestrichelt in `--ink` 2 px. Versuch durchgezogen in `--accent` 2,4 px. Hervorhebung als Fläche `color-mix(... 12%)`. Silben-Pinyin darunter, hervorgehobene Silbe in `--accent-text`.
    - `compact` zeigt nur die hervorgehobene Silbe mit Nachbarn.
    - `role="img"` mit `aria-label` aus `t.trainer.curveLabel(py, expected, actual)`.
    - Konturen je Ton (y 0 = hoch, 60 = tief): 1 → 12→12, 2 → 40→18, 3 → 45→55→40, 4 → 10→50, 5 → 35→38
  - `GradeChip({ grade }: { grade: Grade })`: umrandete Pille mit Text aus `t.grade[grade]` (`good:'Отлично'`, `work:'Доработать'`, `unrecognized:'Не расслышали'`). Bei `unrecognized` Text in `--muted`.
  - `LevelMark({ level, withLabel }: { level: Level; withLabel?: boolean })`: voll `--ink` / halb `--ink` / Ring `--accent`, `aria-label` aus `t.level` (`ok:'уверенно'`, `mid:'неуверенно'`, `hard:'трудно'`)
  - `CloneTag({ kind }: { kind: 'clone' | 'sample' | 'partner' })` → «клон» / «образец» / «собеседник», Mono 9 px, Rahmen `currentColor`
  - `VariantSwitch({ variantKey }: { variantKey: VariantKey })`
    - Pille «ВАР» + Optionen aus `VARIANTS[variantKey]`
    - `role="radiogroup"` mit `aria-label` aus `t.prototype.variant`
    - gestrichelt `--muted`, aktive Option gefüllt `--muted` mit Text `--bg`
    - jede Option mindestens 44 × 44 px Tippfläche über Padding bzw. Pseudo-Element
  - `StepBar({ index, total = 7 }: { index: number; total?: number })`: Segmente erledigt `--ink`, aktuell `--accent`, offen `--line`. `aria-label` = `t.session.stepOf(index+1, total)`.
  - `ProgressRing({ done, total, tone }: { done: number; total: number; tone: 'onInverse' | 'onBg' })` mit Mono-Text `done/total`
  - `PhraseText({ phrase, reveal, highlight, size }: { phrase: Pick<Phrase,'hanzi'|'syllables'|'ru'>; reveal: { hanzi: boolean; pinyin: boolean; ru: boolean }; highlight?: number; size: 'stage' | 'bubble' | 'row' })`
    - Hanzi in `--font-cjk`
    - Pinyin als Silben-Spans, die nur **zwischen** Silben umbrechen
    - Verdeckte Teile als Fläche mit `t.session.revealLater` («Покажем после попытки»)
  - `MicButton({ state, onPress, level }: { state: 'idle' | 'recording' | 'processing' | 'disabled'; onPress(): void; level: number | null })`
    - 76 px, `--accent`, Mikrofon-Icon. Bei `recording` ein Stopp-Quadrat und ein Ring, dessen Größe dem Pegel folgt.
    - `aria-label` aus `t.session.record` / `t.session.stop`
  - `Bubble({ who, children }: { who: 'partner' | 'clone' | 'user'; children: ReactNode })`: Hintergründe `--surface-muted` / `--surface-inverse` / Rahmen `--ink`

- [ ] **Step 1: Tests (`trainer.test.tsx`)**
  - `ToneCurve` mit `bank-card`, `highlight:6` → `getByRole('img', {name: /háng/})`
  - `PhraseText` mit `reveal.pinyin=false` → Text «Покажем после попытки» sichtbar, `queryByText('háng')` null
  - `VariantSwitch` → 3 Radios. Klick auf «A» setzt `useProto.getState().variants.progressMap==='A'`
  - `LevelMark level="hard"` → `aria-label` «трудно»
  - `tokens.test.ts`: Kontrastregel `ink/surfaceMuted` in allen Themes erfüllt
- [ ] **Step 2:** `npm test` → FAIL
- [ ] **Step 3:** umsetzen. Im Styleguide:
  - alle neuen Bausteine mit Zuständen
  - `GradeChip` in 3 Stufen, `LevelMark` in 3 Stufen, `MicButton` in 4 Zuständen
  - `ToneCurve` normal und kompakt
  - ein **Pinyin-Musterblock** mit allen Tonzeichen aus Spec 4.1 in Onest, groß
- [ ] **Step 4:** `npm test` → PASS. Dann `npm run dev` und `#styleguide` im Browser öffnen, den Pinyin-Musterblock prüfen. Fehlen Zeichen oder sitzen Tonzeichen falsch, Pinyin auf eine Ausweichschrift mit vollem Latin Extended umstellen (Spec 4.1) und das im Styleguide notieren.
- [ ] **Step 5: Commit** `feat: Bausteine für den Sprechtrainer und Styleguide`

---

### Task 7: Onboarding

**Files:**
- Modify: `src/features/onboarding/OnboardingFlow.tsx`, `steps.tsx`, `onboarding.module.css`, `src/app/App.tsx`
- Create: `src/features/onboarding/VoiceRecordStep.tsx`
- Test: `src/features/onboarding/onboarding.test.tsx`, `e2e/onboarding.spec.ts`

**Interfaces:**
- Consumes: `useVoice` (Task 4), `useStudy.seedExperienced` (Task 3), `startMic`, `speak` (Task 5), `LevelMeter`, `MicButton`, `CloneTag` (Task 6)
- Produces: `VoiceRecordStep({ onDone, onBack }: { onDone(): void; onBack(): void })`, auch für «Перезаписать голос» (Task 17)
- `App`: Onboarding zeigt sich, solange `!onboardingDone || rerecord`.

**Ablauf (Spec 6.1):**
- `welcome` → `goal` → `level` → `consent` → `record` → `creating` → `ready`
- «Позже» ab `consent`: `completeOnboarding()` mit `clone='none'`
- Ablehnen bei `consent`: Button «Продолжить с образцом», wirkt wie «Позже»
- Ziel und Niveau landen in `study` (`setGoal`, `setLevel`)
- Bei `completeOnboarding` wird `seedExperienced(today(), goal, level)` aufgerufen, wenn `study.learned` leer ist (Spec 6.1: gleich der erfahrene Zustand)
- `VoiceRecordStep`:
  - zeigt `onboardingReadText`
  - startet und stoppt per `MicButton`, stoppt automatisch nach 10 000 ms
  - «Готово» erst ab 5000 ms Aufnahme aktiv
  - `peak < SILENCE_PEAK` → Hinweis `t.onboarding.tooQuiet` und Neuaufnahme
  - `denied`/`unavailable` → Erklärtext `t.mic.denied` und `PrototypeHint` «Пропустить запись», das wie eine gelungene Aufnahme weitergeht
- `creating`: 3000 ms (`CREATING_MS = 3000`), dann `finishCreating()`
- `ready`: «Ваш голос готов», `CloneTag clone`, Play spricht `你好，我叫…` über `speak`, CTA «К занятиям»
- Willkommen enthält den Ehrlichkeitssatz aus Spec 6.1 wörtlich.

- [ ] **Step 1: Tests**
  - Durchklicken mit gemocktem `startMic`: am Ende `onboardingDone===true`, `clone==='ready'`, `todayStatus.newCount===6`
  - «Позже» bei `consent` → `clone==='none'`
  - `startMic` rejected `denied` → Text aus `t.mic.denied` sichtbar und `PrototypeHint` führt weiter
  - Aufnahme mit `peak 0.01` → `t.onboarding.tooQuiet` sichtbar
  - E2E (`desktop`, Chromium mit `--use-fake-ui-for-media-stream --use-fake-device-for-media-stream` in `playwright.config.ts` für dieses Projekt): `reset` → durchklicken → Tab «Сегодня» sichtbar
- [ ] **Step 2:** `npm test` → FAIL
- [ ] **Step 3:** umsetzen. `e2e/screens.ts`: alle 7 Schritte, dazu `onboarding-record-denied` (Szenario `micDenied` + `voice.startRerecord()`).
- [ ] **Step 4:** `npm test` → PASS. `npx playwright test e2e/onboarding.spec.ts --project=desktop` → PASS
- [ ] **Step 5: Commit** `feat: Onboarding mit Ziel, Niveau, Einwilligung und echter Aufnahme`

---

### Task 8: Сегодня und Flow-Host

**Files:**
- Modify: `src/features/today/TodayScreen.tsx` (+ `.module.css`), `src/app/MainShell.tsx`
- Create: `src/app/FlowHost.tsx`
- Test: `src/features/today/today.test.tsx`

**Interfaces:**
- Consumes: `todayStatus`, `isMissedDay`, `startToday` (Task 3), `useFlow` (Task 4), `ProgressRing` (Task 6), `formatWeekdayDate`, `formatDue`
- Produces: `FlowHost()` in `MainShell`
  - rendert je nach `flow.kind` den Vollbild-Ablauf über Tabs und Dock
  - Das Dock bleibt im DOM, aber `inert` und `aria-hidden` darunter.
  - Vorerst nur Platzhalter, die Abläufe folgen in den Tasks 10–15.

**Inhalt (Spec 6.2, Referenz `v2/sitzung-layout.html` links):**
- Titel und `formatWeekdayDate(todayDate())`
- **Karte** (`surfaceInverse`):
  - Mono-Label `t.today.sessionLabel(min)` (min = `max(5, total) + 2`, gerundet)
  - Titel = Lektionstitel aus `courses[goal].lessons[lessonIndex].title`
  - Meta `t.today.meta(newCount, reviewCount)` mit Plural
  - `ProgressRing`
  - CTA «Начать» oder «Продолжить» → `startToday()` + `flow.open({kind:'session', source:{type:'today'}})`
- Zustand `done`: «На сегодня всё», `t.today.next(formatDue(...))`, Button `variant="outline"` «Ещё 5 фраз» → `startToday(true)` + Flow
- `isMissedDay`: Meta ersetzt durch `t.today.welcomeBack` («С возвращением. Начнём с короткого повторения»)
- Unter der Karte: Button `variant="plain"` `t.today.listen(min)` («Повторить на слух · 6 мин») → `flow.open({kind:'listen'})`
- **Schnellzugriffe:** Курс (Tab `course`, Push `course.lessons`), Аудио-дневник (Tab `progress`, Segment Дневник über `?tab=diary`-Param), Карта произношения (Tab `progress`)
- `clone==='none'`: Zeile «Создайте свой голос» → `voice.startRerecord()`. Bei `'creating'`: «Голос создаётся…» ohne Aktion.
- `proto.offline`: Banner `t.offline.banner` über `useUi.showBanner`, einmal pro Sitzung (Spec 6.9)

- [ ] **Step 1: Tests**
  - nach `ready`: Text «6 новых фраз · 4 повторения» und Ring «0/10»
  - nach `sessionDone`: «На сегодня всё», Button «Ещё 5 фраз»
  - nach `missedDay`: Text «С возвращением»
  - nach `cloneNone`: «Создайте свой голос»
  - Klick «Начать» → `useFlow.getState().flow.kind==='session'`
- [ ] **Step 2:** `npm test` → FAIL
- [ ] **Step 3:** umsetzen. Screens in `e2e/screens.ts`: `today`, `today-done`, `today-missed`, `today-clone-none`, `today-offline`.
- [ ] **Step 4:** `npm test` → PASS
- [ ] **Step 5: Commit** `feat: Screen «Сегодня» mit Sitzungskarte und Zuständen`

---

### Task 9: Sitzungsablauf als Zustandsmaschine

**Files:**
- Create: `src/features/session/machine.ts`
- Test: `src/features/session/machine.test.ts`

**Interfaces:**
- Consumes: `Phrase`, `Grade`, `QueueItem` (Tasks 2, 3)
- Produces:
  ```ts
  export type StepId = 'context' | 'listen' | 'speak' | 'reveal' | 'analysis' | 'correction' | 'final' | 'next';
  export const STEPS_NEW: StepId[]    = ['context','listen','speak','analysis','correction','final','next'];
  export const STEPS_REVIEW: StepId[] = ['context','speak','reveal','analysis','correction','final','next'];
  export interface ItemState { phraseId: string; kind: ItemKind; step: StepId; usedHint: boolean; firstGrade?: Grade; finalGrade?: 'good'|'work'; lastGrade?: Grade; correctionTries: number; clipIds: string[] }
  export type ItemEvent =
    | { type: 'next' }
    | { type: 'hint' }
    | { type: 'recorded'; silent: boolean; clipId?: string }
    | { type: 'restart' };
  export function initItem(q: QueueItem): ItemState;
  export function reduce(s: ItemState, e: ItemEvent, ctx: { phrase: Phrase; forceUnrecognized: boolean }): ItemState;
  export function stepIndex(s: ItemState): number;              // 0..6 für StepBar
  export function revealFor(s: ItemState): { hanzi: boolean; pinyin: boolean; ru: boolean };
  export function gradeFor(phrase: Phrase, attemptNo: 0 | 1, usedHint: boolean): 'good' | 'work';
  export const CORRECTION_TRIES = 3;
  ```

**Regeln (Spec 6.3):**
- `gradeFor`:
  - `phrase.attempts?.[attemptNo].grade`, ohne `attempts` immer `'good'`
  - `usedHint && grade==='good'` → `'work'`
- `recorded`:
  - `silent || forceUnrecognized` → `lastGrade='unrecognized'`, Schritt bleibt gleich.
  - Im Schritt `speak` → `firstGrade = gradeFor(…,0,…)`. Danach `new` → `analysis`, `review` → `reveal`.
  - Im Schritt `correction`: `correctionTries += 1`, `lastGrade` = `'work'` beim ersten Versuch, sonst `'good'`. Nach `CORRECTION_TRIES` oder bei `'good'` geht es per `next` weiter.
  - Im Schritt `final` → `finalGrade = gradeFor(…,1,false)`, Schritt `next`.
- `next`:
  - `context` → `listen` (new) bzw. `speak` (review)
  - `listen` → `speak`
  - `reveal` → `analysis`
  - `analysis` → `correction`, **außer** `firstGrade==='good'` → `final`
  - `correction` → `final`
  - `next` → unverändert (der Aufrufer schließt das Item ab)
- `hint` nur in `speak` bei `review`: `usedHint=true`
- `revealFor`:
  - `new`: Hanzi immer, Pinyin und Russisch ab `analysis`
  - `review`: Russisch immer (Stichwort), Hanzi und Pinyin ab `reveal`
- `restart` → `initItem` (nach dem Neuladen, Review Focus 3)
- `stepIndex` = Position in `STEPS_NEW` bzw. `STEPS_REVIEW`

- [ ] **Step 1: `machine.test.ts`**
  - **Neue Phrase `bank-card`, Glückspfad:** `next` → `listen`, `next` → `speak`, `recorded` → `analysis` mit `firstGrade 'work'`, `next` → `correction`, 2× `recorded` → `lastGrade 'good'`, `next` → `final`, `recorded` → `next` mit `finalGrade 'good'`
  - neue Phrase, Versuch 1 `good` → `analysis` → `next` springt direkt auf `final`
  - `recorded` mit `silent:true` in `speak` → Schritt bleibt `speak`, `lastGrade 'unrecognized'`
  - `forceUnrecognized:true` → dito
  - **Wiederholung mit Hinweis:** `hint`, `recorded` → `firstGrade` nie `'good'`
  - `revealFor`:
    - `new` in `speak` → `{hanzi:true, pinyin:false, ru:false}`
    - `review` in `speak` → `{hanzi:false, pinyin:false, ru:true}`
    - `review` in `analysis` → alles `true`
  - **Prinzip 1 (Erfolgskriterium 3):** Für jede Phrase aus `phrases` und beide `kind` gilt: Solange `firstGrade` undefiniert ist, ist `revealFor(s).pinyin === false`. Geprüft, indem man nur mit `next` bis `speak` läuft.
  - Phrase mit `attempts[1].grade 'work'` → `finalGrade 'work'`
  - `stepIndex` ist bei `final` = 5 für beide Arten
- [ ] **Step 2:** `npm test` → FAIL
- [ ] **Step 3:** umsetzen
- [ ] **Step 4:** `npm test` → PASS
- [ ] **Step 5: Commit** `feat: Zustandsmaschine der Sitzung`

---

### Task 10: Sitzungs-Screen

**Files:**
- Create in `src/features/session/`: `SessionFlow.tsx`, `Stage.tsx`, `BottomBar.tsx`, `AnalysisPanel.tsx`, `CorrectionPanel.tsx`, `SessionSummary.tsx`, `useRecorder.ts`, `session.module.css`
- Modify: `src/app/FlowHost.tsx`
- Test: `src/features/session/session.test.tsx`, `e2e/session.spec.ts`

**Interfaces:**
- Consumes:
  - `reduce`, `initItem`, `revealFor`, `stepIndex` (Task 9)
  - `useStudy` (`session`, `completeItem`, `endSession`, `startPractice`)
  - `useClips`, `useProto`, `speak`, `startMic`, `playClip`, `formatDue`, `nextReview`
  - `useSettings.sampleRate` für jede Ausgabe über `speak` (die Korrektur nutzt immer `'slow'`)
  - `useVoice.clone` → `voiceLabel()` bestimmt, ob «клон» oder «образец» erscheint und welche `voice` an `speak` geht
  - Bausteine aus Task 6
- Produces:
  - `useRecorder(): { state: 'idle' | 'recording' | 'processing' | 'denied' | 'unavailable' | 'error'; level: number | null; start(): void; stop(): void; result: null | { silent: boolean; clipId?: string } }`
    - `AUTO_STOP_MS = 8000`, `PROCESSING_MS = 600`
    - legt den Clip in `useClips` mit `day: today()` ab
  - `SessionFlow({ source }: { source: SessionSource })`
    - baut die Queue:
      - `today` → `useStudy.session`
      - `scenario`/`lesson`/`material` → deren `phraseIds` als `new`, die gelernten als `review`, über `startPractice`
      - `spot` → `spot.phraseIds` als `new`
  - `BottomBar({ voice, onClone, mic, onMic, level, onMe, meEnabled, cloneHint })`, auch im Dialog genutzt (Task 14)
    - `voice: 'clone' | 'sample'`
    - `cloneHint: boolean` beschriftet «Клон» als «Подсказка» (Wiederholung, Schritt `speak`)

**Screen (Spec 6.3, Referenz `v2/sitzung-layout.html` Mitte):**
- **Kopf:** `×` (`aria-label` «Закрыть»), Mono `t.session.phraseOf(i+1, n)`, `StepBar`, Mono-Label `t.session.steps[step]` in `--accent-text` mit Nummer
- **Bühne:** Situation (Mono `--muted`), `PhraseText` mit `revealFor`, darunter das Wechselfeld je Schritt:
  - `context`: Satz + Button «Дальше»
  - `listen`: spricht automatisch einmal, Hinweis `t.session.listenHint`, Button «Дальше» (erst nach Ende der Ausgabe aktiv)
  - `speak`: `t.session.sayAloud` (new) bzw. `t.session.sayFromMemory(ru)` (review)
  - `reveal`: spricht automatisch einmal, «Дальше»
  - `analysis`: `AnalysisPanel` → `GradeChip`, `ToneCurve` (Vorbild gegen `userTones` des Versuchs 1, `highlight = focus.syllable`), `focus.text`, Ausklapper «Подробнее» mit 5 Zeilen `LevelMark` je `details`
  - `correction`: `CorrectionPanel` → Silbe groß, «▶ медленно» (spricht die Silbe mit `rate:'slow'`), Minimalpaar als zwei Play-Pillen, Zähler der Versuche, Hinweis «≈ 30 сек»
  - `final`: `t.session.finalHint`
  - `next`: `GradeChip finalGrade`, bei `work` `t.session.backTomorrow`, Mono `t.session.nextReview(formatDue(...))`, Button «Следующая фраза» bzw. «Завершить»
- **Leiste:** `BottomBar` immer sichtbar
  - «Клон» spricht `phrase.hanzi`, in `review/speak` löst es zusätzlich `hint` aus
  - «Я» spielt den letzten Clip
  - Mikrofon ist in `context`, `listen`, `reveal`, `analysis` und `next` `disabled`, aber **sichtbar** (Prinzip 2)
- **Unrecognized:** Hinweis `t.session.unrecognized` («Не расслышали. Попробуйте ближе к микрофону»), aria-live
- **Mikrofon `denied`/`unavailable`:** Bühne zeigt `t.mic.denied` mit Erklärung zu den iOS-Einstellungen. `PrototypeHint` «Продолжить без записи» sendet `recorded` mit `silent:false`, damit der Ablauf durchklickbar bleibt. `error` → `t.mic.error` und erneuter Versuch.
- **Stumme Sprachausgabe:** einmal pro Sitzung dezenter Hinweis `t.speech.silent`
- Übergang zwischen Schritten: 180 ms Überblenden, unter reduced-motion ohne
- `×` bei `done > 0` oder Schritt ≠ `context` → `ActionSheet` «Закончить сессию? Прогресс сохранится» mit «Закончить» / «Продолжить»
- Nach dem letzten Item: `SessionSummary`
  - «Сессия завершена»
  - Mono `t.summary.meta(n, min)`
  - schwierigste Stelle = Item mit `firstGrade 'work'` und den meisten `correctionTries`, mit «▶ до / ▶ после» (erster und letzter Clip)
  - Plan gruppiert nach `formatDue`
  - CTA «Готово» → `endSession()`, `flow.close()`
- Neuladen mitten in der Sitzung: Das aktuelle Item startet mit `restart`, «Я» ist ohne Clip deaktiviert.

- [ ] **Step 1: Tests** (`speak` und `startMic` gemockt; der Mic-Mock liefert `peak 0.5`, mit Option `0.01`)
  - Sitzung nach `ready` öffnen: Kopf «Фраза 1 / 10», Leiste mit «Клон», Mikrofon und «Я» sichtbar
  - Wiederholung in `speak`: Pinyin nicht im DOM, russisches Stichwort sichtbar
  - Aufnahme mit `peak 0.01` → «Не расслышали» und weiterhin Schritt `speak`
  - `startMic` rejected `denied` → `t.mic.denied` sichtbar, «Клон» klickbar und ruft `speak` auf (Review Focus 1)
  - `speak` liefert `{silent:true}` → Hinweis `t.speech.silent` genau einmal (Review Focus 2)
  - eine neue Phrase komplett durchspielen → `useStudy.getState().review['bank-card']` gesetzt
  - alle 10 durchspielen (Prototyp-Hint nutzen) → «Сессия завершена»
  - Rehydrieren mitten in der Sitzung → Item bei `context`, «Я» `disabled` (Review Focus 3)
  - E2E (`desktop` mit Fake-Mikrofon): Sitzung starten, erste Phrase bis «Следующая фраза»
- [ ] **Step 2:** `npm test` → FAIL
- [ ] **Step 3:** umsetzen. Screens in `e2e/screens.ts`: `session-context`, `session-speak-review`, `session-analysis`, `session-analysis-details`, `session-correction`, `session-next`, `session-unrecognized`, `session-mic-denied`, `session-summary`. Für Zwischenzustände setzt `devHooks` den Item-Zustand über `window.__golos.session.setItem(...)`.
- [ ] **Step 4:** `npm test` → PASS. `npx playwright test e2e/session.spec.ts --project=desktop` → PASS. Dann mit `npm run dev -- --host` auf einem echten iPhone im LAN kurz prüfen: Ton, Mikrofon-Abfrage, Wiedergabe von «Я». Funktioniert das wegen fehlendem HTTPS nicht, nach dem Deploy in Task 19 nachholen.
- [ ] **Step 5: Commit** `feat: Sitzung als feste Bühne mit Aufnahme und Analyse`

---

### Task 11: Passive Wiederholung „ohne Bildschirm“

**Files:**
- Create: `src/features/listen/ListenFlow.tsx`
- Modify: `src/features/listen/ListenFlow.module.css` (aus `NightPlayer.module.css` in Task 1), `src/app/FlowHost.tsx`
- Test: `src/features/listen/listen.test.tsx`

**Interfaces:**
- Consumes: `speak`, `estimateMs`, `dueIds` + gelernte Phrasen, `ProgressLine`, `PlayButton`, `CloneTag`
- Produces: `ListenFlow()`, `PAUSE_FACTOR = 1.5`

**Inhalt (Spec 6.4):**
- `data-theme="night"`
- Titel `t.listen.title`, `CloneTag`, Phrase als Hanzi (ohne Pinyin), Fortschrittslinie über alle Phrasen
- Steuerung: Play/Pause groß, «−1 фраза» / «+1 фраза» (je ≥ 44 px)
- Hinweis `t.listen.screenOff`
- **Ablauf:** spricht Phrase i → Pause `PAUSE_FACTOR × estimateMs(hanzi)` mit Text `t.listen.repeat` («Повторите вслух») → i+1
- Phrasen: heute fällige Wiederholungen, dann die zuletzt gelernten, höchstens 12
- Am Ende: `t.listen.done` + «Готово»

- [ ] **Step 1: Tests** (Fake-Timer, `speak` gemockt, löst sofort auf)
  - Start → `speak` mit der ersten Phrase aufgerufen, dann Text «Повторите вслух»
  - nach `1.5 × estimateMs` → `speak` mit der zweiten Phrase
  - Pause stoppt das Weiterschalten
  - kein Mikrofon-Aufruf (`startMic` nie aufgerufen)
- [ ] **Step 2:** FAIL → **Step 3:** umsetzen, Screens `listen`, `listen-pause` → **Step 4:** PASS
- [ ] **Step 5: Commit** `feat: passive Wiederholung zum Nachsprechen`

---

### Task 12: Tab «Курс»

**Files:**
- Modify: `src/features/course/CourseHome.tsx`
- Create: `src/features/course/LessonsScreen.tsx`, `ScenarioScreen.tsx`, `MaterialScreen.tsx`, `course.module.css`
- Modify: `src/app/screens.tsx`
- Test: `src/features/course/course.test.tsx`

**Interfaces:**
- Consumes: `courses`, `scenarios`, `dialogs`, `allMaterials()`, `useStudy` (`goal`, `lessonIndex`), `useNav`, `useFlow`
- Produces: Screens `course.home`, `course.lessons`, `course.scenario` (Param `id`), `course.material` (Param `id`)

**Inhalt (Spec 6.5):**
- `course.home`, Gruppen mit Mono-Überschriften:
  - **МОЙ КУРС:** Zeile mit Kurstitel + `t.course.lessonOf(lessonIndex+1, 12)` → `course.lessons`
  - **СЦЕНАРИИ:** 7 Zeilen
  - **ДИАЛОГ С ИИ:** eine Zeile je Dialog → `flow.open({kind:'dialog', id})`, bei `offline` deaktiviert mit `t.offline.short`
  - **СВОИ МАТЕРИАЛЫ:** Zeilen mit Phrasen-Anzahl → `course.material`, dazu «+ Добавить материал» → `flow.open({kind:'addMaterial'})` (offline deaktiviert)
- `course.lessons`:
  - 12 Zeilen, Status erledigt (✓) / aktuell / gesperrt (muted, aber antippbar mit Hinweis)
  - Lektionen mit Phrasen → «Начать» startet `session` mit `source:{type:'lesson', index}`
- `course.scenario`:
  - Beschreibung, Anzahl, Liste **nur russisch** (Prinzip 1)
  - «Начать сессию» und, falls `dialogId`, «Диалог»
  - Ohne Phrasen: `EmptyState` mit `t.course.soon` («Фразы для этого сценария готовятся»), keine Start-Buttons
- `course.material`: Titel, Phrasen russisch, «Начать сессию» (`source:{type:'material', id}`)

- [ ] **Step 1: Tests**
  - `course.home` zeigt «Урок 4 из 12» und 7 Szenarien
  - Szenario `bank`: Liste enthält «Я хочу оформить банковскую карту.», **nicht** «银行»
  - Szenario `doctor` → «Фразы для этого сценария готовятся»
  - «Начать сессию» → Flow `session` mit `source.type==='scenario'`
  - `offline` → Dialog-Zeile `disabled`
- [ ] **Step 2:** FAIL → **Step 3:** umsetzen, Screens `course`, `course-lessons`, `course-scenario`, `course-scenario-empty`, `course-material` → **Step 4:** PASS
- [ ] **Step 5: Commit** `feat: Tab «Курс» mit Kurs, Szenarien und eigenen Materialien`

---

### Task 13: Ablauf „Material hinzufügen“

**Files:**
- Create: `src/features/course/AddMaterialFlow.tsx`
- Modify: `src/app/FlowHost.tsx`
- Test: `src/features/course/addMaterial.test.tsx`

**Interfaces:**
- Consumes: `sampleTextZh`, `sampleTextRu`, `samplePhrasesZh`, `samplePhrasesRu`, `useMaterials.add`, `TextField`, `PrototypeHint`, `PhraseText`
- Produces: `AddMaterialFlow()`, `detectLang(text: string): 'zh' | 'ru' | null`. `zh`, wenn mehr als 30 % der Nicht-Leerzeichen CJK sind; `ru`, wenn kyrillisch; sonst `null`.

**Ablauf (Spec 6.5):**
- `source`: Textfeld und Button «Файл» (simuliert: setzt `sampleTextZh`). Dazu `PrototypeHint` «Пример: китайский текст» / «Пример: русский текст». «Дальше» ist bei leerem oder nur aus Leerzeichen bestehendem Text deaktiviert.
- `detect`: `t.material.detected[lang]`. Bei `null` → `t.material.unknown` und zurück.
- `review`:
  - Phrasenliste aus `samplePhrasesZh` bzw. `samplePhrasesRu` (eingegebener Text wird nicht geparst, Spec: simuliert)
  - je Zeile `PhraseText` mit allem sichtbar und «Удалить»
  - bei `ru` je Zeile Mono-Hinweis «перевод — проверьте»
  - «Дальше» erst bei ≥ 1 Phrase
- `name`: Vorschlag `t.material.defaultName(lang)`, leer nicht erlaubt
- `done`: «Материал готов», `add(...)`, Button «К материалу» → Flow schließen, Tab `course`, Push `course.material`

- [ ] **Step 1: Tests**
  - `detectLang('我想办一张银行卡')`=`'zh'`, `detectLang('Мне нужно к врачу')`=`'ru'`, `detectLang('hello')`=`null`
  - russisches Beispiel durchlaufen → 4 Zeilen mit «перевод — проверьте»
  - eine löschen → 3, Name leeren → «Готово» `disabled`
  - Abschluss → `allMaterials().length` um 1 höher
- [ ] **Step 2:** FAIL → **Step 3:** umsetzen, Screens `material-source`, `material-review-ru`, `material-done` → **Step 4:** PASS
- [ ] **Step 5: Commit** `feat: eigene Materialien hinzufügen mit Spracherkennung`

---

### Task 14: KI-Dialog

**Files:**
- Create: `src/features/dialog/DialogFlow.tsx`, `dialog.module.css`
- Modify: `src/app/FlowHost.tsx`
- Test: `src/features/dialog/dialog.test.tsx`

**Interfaces:**
- Consumes: `dialogs`, `speak`, `useRecorder`, `BottomBar` (Task 10), `Bubble`, `CloneTag`, `GradeChip`, `ToneCurve`, `Sheet`, `PhraseText`
- Produces: `DialogFlow({ id }: { id: string })`

**Ablauf (Spec 6.6, Referenz `v2/dialog-layout.html` links):**
- Kopf: `×`, Mono `t.dialog.header(title, i+1, 5)`
- **Chat-Verlauf**, je Wechsel:
  - Partner-`Bubble` mit Rolle, Hanzi und Russisch, spricht automatisch mit `voice:'partner'`
  - Zug-Block (orange Rahmen 1,5 px `--accent`): «Ваша очередь», Stichwort, `t.dialog.turnHint`
  - Nach «Клон»: schwarze `Bubble` mit `CloneTag` und Hanzi
  - Nach eigener Aufnahme: `Bubble` `user` mit Wellen-Ersatz und `GradeChip` (`turn.user.grade`, oder `unrecognized` bei Stille)
- Mikrofon erst aktiv, wenn der Klon die Replik einmal gesprochen hat (Spec 6.6: erst Klon, dann selbst)
- Tipp auf `GradeChip` → `Sheet` mit `ToneCurve` (`compact`) und `focus.text`
- Verlauf scrollt automatisch zum aktuellen Zug, unter reduced-motion ohne Animation
- Ende: Zusammenfassung «Диалог завершён», schwierigste Replik, «Повторить диалог», «Готово»
- Leiste unten = `BottomBar`

- [ ] **Step 1: Tests**
  - Start → `speak` mit Partner-Satz 1 und `voice:'partner'`
  - Mikrofon `disabled` bis «Клон» gedrückt → dann aktiv
  - Aufnahme → Nutzerblase mit Chip, nächster Partner-Satz erscheint
  - 5 Wechsel → «Диалог завершён»
  - Stille → Chip «Не расслышали», derselbe Zug bleibt aktiv
- [ ] **Step 2:** FAIL → **Step 3:** umsetzen, Screens `dialog-turn`, `dialog-after-clone`, `dialog-analysis-sheet`, `dialog-end` → **Step 4:** PASS
- [ ] **Step 5: Commit** `feat: KI-Dialog als Chat mit Vorsprechen durch den Klon`

---

### Task 15: Прогресс – Bereitschaft, Aussprachekarte in drei Varianten, Analyse einer Stelle

**Files:**
- Modify: `src/features/progress/ProgressScreen.tsx`
- Create: `src/features/progress/PronunciationMap.tsx`, `SpotFlow.tsx`, `progress.module.css`
- Modify: `src/app/FlowHost.tsx`
- Test: `src/features/progress/progress.test.tsx`

**Interfaces:**
- Consumes: `toneLevels`, `soundGrid`, `spots`, `readinessByLevel`, `useStudy.level`, `useVariant('progressMap')`, `VariantSwitch`, `LevelMark`, `SegmentedControl`, `ProgressLine` (für die Bereitschaft), `useClips`, `playClip`, `speak`
- Produces:
  - `PronunciationMap({ variant }: { variant: 'A' | 'B' | 'C' })`
  - `SpotFlow({ id }: { id: string })`
  - `beforeAfter(spot: Spot): { before?: Clip; after?: Clip; sample: boolean }`: echte Clips der Spot-Phrasen, falls vorhanden, sonst `sample:true`

**Inhalt (Spec 6.7, Referenz `v2/fortschritt-karte.html`):**
- Kopf: Titel «Прогресс» + `VariantSwitch variantKey="progressMap"` rechts, **nur wenn Segment «Карта» aktiv** ist
- `SegmentedControl` «Карта · Дневник». Das Segment übernimmt den Param `tab=diary` aus Task 8.
- Bereitschaft: `t.progress.readiness(level)` + `readinessByLevel[level]` % als Linie mit Punkt (nicht ziehbar, `aria-label`)
- **A · Raster:** 4 Tonkacheln (Tonsymbol als kleine Kurve, `LevelMark`), Raster 4 × 3 der Laute, Legende mit `LevelMark withLabel`. Kacheln mit `hard` haben einen Rahmen in `--accent`.
- **B · Liste:** «Трудные места · n» sortiert hard → mid, Zeilen mit Label, Beispiel (hervorgehobene Silbe in `--accent-text`), `countLabel(attempts, FORMS.attempt)`, Pillen «▶ до / ▶ после». Danach «Уже уверенно · n» als eine Zeile.
- **C · Kombination:** Tonkacheln, die 3 schwierigsten Stellen mit Pillen, Zeile «Все звуки · 15 →». Sie zeigt das Raster aus A unterhalb des Blocks aufgeklappt, ohne neuen Screen.
- Tipp auf Ton, Laut oder Stelle → `flow.open({kind:'spot', id})`. Für Töne und Laute ohne eigenen Spot nimmt man den passenden Spot (`tone2`, `sound-r`, …), sonst nichts antippbar.
- **«▶ до / ▶ после»:** spielt echte Clips über `playClip`. Bei `sample:true` simulierte 1,5 s mit kleinem Hinweis «пример» im `PrototypeHint`-Stil.
- **SpotFlow:**
  - `×`, Titel = `spot.label`, Erklärung, `ToneCurve` mit `spot.example`
  - Minimalpaar als zwei Play-Pillen (`speak` mit `voice: clone/sample`)
  - eigene Aufnahmen (`forPhrase`) mit Play
  - CTA «Потренировать» → `flow.open({kind:'session', source:{type:'spot', id}})`

- [ ] **Step 1: Tests**
  - Standard C → Zeile «Все звуки» sichtbar
  - über `VariantSwitch` auf «A» → Raster mit 12 Lauten
  - auf «B» → «Трудные места · 4»
  - nach Rehydrieren bleibt «B» (Erfolgskriterium 4)
  - Wechsel auf «Дневник» → `VariantSwitch` nicht im DOM
  - Bereitschaft bei `level 2` → «60 %»
  - Tipp auf «2-й тон» → Flow `spot`, «Потренировать» → Flow `session` mit `source.type==='spot'`
  - kein Prozentwert außer der Bereitschaft im Screen (Regex `/\d+\s?%/` genau einmal)
- [ ] **Step 2:** FAIL → **Step 3:** umsetzen, Screens `progress-map-a`, `progress-map-b`, `progress-map-c`, `progress-map-c-all`, `spot` → **Step 4:** PASS
- [ ] **Step 5: Commit** `feat: Fortschritt mit drei Kartenvarianten und Analyse einer Stelle`

---

### Task 16: Audio-Tagebuch

**Files:**
- Create: `src/features/progress/Diary.tsx`
- Modify: `src/features/progress/ProgressScreen.tsx`
- Test: `src/features/progress/diary.test.tsx`

**Interfaces:**
- Consumes: `diarySeed`, `useStudy.diarySeedCleared`, `useClips`, `today()`, `addDays`, `formatDay`, `phraseById`, `playClip`, `EmptyState`
- Produces:
  - `diaryEntries(input: { seed: DiarySeed[]; seedCleared: boolean; clips: Clip[]; today: string }): { day: string; items: { phraseId: string; first?: Clip; last?: Clip; firstDay: string; sample: boolean }[] }[]`
  - rein, exportiert aus `Diary.tsx`

**Inhalt (Spec 6.7 Дневник):**
- Gruppen nach dem Tag der **letzten** Aufnahme, neueste zuerst
- Überschrift aus `formatDay` mit großem Anfangsbuchstaben («Сегодня», «Вчера», «8 декабря»)
- Zeile: Hanzi (`--font-cjk`) + Russisch, Mono `t.diary.since(formatDay(firstDay))`, Pillen «▶ первая / ▶ последняя»
  - Bei nur einem Clip nur «▶ первая»
  - `sample`-Einträge spielen simuliert mit Hinweis «пример»
- Echte Clips einer Phrase **ersetzen** den Seed-Eintrag derselben Phrase
- Leer (nach `dataDeleted`): `EmptyState` `t.diary.emptyTitle` / `t.diary.emptyBody`

- [ ] **Step 1: Tests (`diaryEntries`)**
  - Seed mit `daysAgoLast:1` → Gruppe mit Tag `addDays(today,-1)`
  - Seed + echter Clip für dieselbe Phrase heute → nur ein Eintrag, Gruppe heute, `sample:false`
  - `seedCleared:true` und keine Clips → `[]`
  - Clip mit widerrufener URL fehlt in `clips` (nach dem Neuladen) → kein Absturz, Eintrag fällt auf Seed zurück (Review Focus 3)
  - UI nach `dataDeleted` → Leerzustand sichtbar
- [ ] **Step 2:** FAIL → **Step 3:** umsetzen, Screens `diary`, `diary-empty` → **Step 4:** PASS
- [ ] **Step 5: Commit** `feat: Audio-Tagebuch mit erster und letzter Aufnahme`

---

### Task 17: Профиль – Stimme und Privatsphäre, Ziel und Niveau, Einstellungen

**Files:**
- Modify: `src/features/profile/ProfileScreen.tsx`, `ProfileScreen.module.css`
- Create: `src/features/profile/VoicePrivacyScreen.tsx`, `GoalScreen.tsx`
- Modify: `src/app/screens.tsx`
- Test: `src/features/profile/profile.test.tsx`

**Interfaces:**
- Consumes: `useVoice`, `useClips`, `useStudy` (`setGoal`, `setLevel`, `clearDiarySeed`), `useSettings`, `speak`, `ActionSheet`, `Toggle`, `SegmentedControl`, `PrototypeMenu`
- Produces: Screens `profile.voice`, `profile.goal`

**Inhalt (Spec 6.8):**
- `profile.home`, Gruppen:
  - Голос и приватность (Zeile mit Status) → `profile.voice`
  - Цель и уровень → `profile.goal`
  - Оформление (`SegmentedControl` Светлая / Тёмная / Как в системе)
  - Темп образца (Медленно / Обычно)
  - Напоминание (`Toggle` + Uhrzeit-Zeile, Beispieltext `t.profile.reminderSample`)
  - О приложении (Ehrlichkeitssatz wörtlich)
  - `PrototypeMenu`
- `profile.voice`:
  - Status-Karte: `t.voice.status[clone]` und Datum, «▶ Послушать клон» (nur bei `ready`)
  - «Перезаписать голос» → `startRerecord()`
  - Wasserzeichen-Text wörtlich aus Spec 6.8
  - «Удалить все мои записи» → Bestätigung → `clips.clearAll()` + `clearDiarySeed()`
  - «Удалить голос» → Bestätigung → `deleteVoice()`
  - Beide Lösch-Zeilen nutzen die bestehende Klasse `destructive`, es kommt kein neues Farb-Token dazu.
- `profile.goal`: Ziel (4 Optionen) und Niveau (HSK 1–3) als Auswahllisten mit ✓. Änderung wirkt sofort auf «Мой курс» und die Bereitschaft.

- [ ] **Step 1: Tests**
  - «Удалить голос» + Bestätigen → `clone==='none'` und auf «Сегодня» «Создайте свой голос»
  - «Удалить все мои записи» → `diarySeedCleared===true`
  - Ziel «Работа» → `course.home` zeigt den Work-Kurs
  - Niveau HSK 3 → «Готовность к HSK 3 · 30 %»
  - «Перезаписать голос» → Onboarding-Schritt `record` sichtbar, nach Abschluss zurück im Profil mit `clone==='ready'`
- [ ] **Step 2:** FAIL → **Step 3:** umsetzen, Screens `profile`, `profile-voice`, `profile-voice-none`, `profile-goal`, `profile-delete-confirm` → **Step 4:** PASS
- [ ] **Step 5: Commit** `feat: Profil mit Stimme, Privatsphäre, Ziel und Einstellungen`

---

### Task 18: Qualitätsprüfung

**Files:**
- Modify: `e2e/quality.spec.ts` (`INTERACTIVE` unverändert), `e2e/screens.ts`, `playwright.config.ts` (Fake-Mikrofon-Flags für Chromium-Projekte)
- Create: `e2e/principles.spec.ts`, `review/anti-slop-v2.md`, `review/screenshots-v2/` (über `quality.spec.ts`: Pfad `review/screenshots-v2/...`)
- Test: wie oben

**Interfaces:**
- Consumes: alle Screens aus `e2e/screens.ts` (Tasks 7–17)

- [ ] **Step 1: `principles.spec.ts`** (`iphone-390-chromium`)
  - Für jeden Sitzungs-Screen vor `analysis`/`reveal`: kein Element mit Pinyin-Tonzeichen (Regex `/[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/`) sichtbar
  - Auf jedem Screen, auf dem ein Button mit Namen «Клон» sichtbar ist, ist auch der Mikrofon-Button sichtbar
  - Kein Text matcht `/серия|стрик|очк(и|ов)|ура|молодец/i`
  - Vollbild-Abläufe: Dock ist `inert` bzw. nicht fokussierbar
- [ ] **Step 2: Lauf:** `npx playwright test e2e/quality.spec.ts e2e/principles.spec.ts --project=iphone-375 --project=iphone-430 --project=iphone-390-chromium`. Expected: alle PASS (Überlauf, abgeschnittener Text, Touch-Ziele, Sheets, axe).
- [ ] **Step 3: Fehler beheben**, bis Step 2 grün ist. Jede Korrektur in der Aufgabe, deren Code betroffen ist, als eigener `fix:`-Commit.
- [ ] **Step 4: Anti-Slop- und Inhaltsprüfung** mit `avoiding-ai-website-slop` (Copy-Checkliste) auf die Screenshots in `review/screenshots-v2/iphone-390-chromium/`, dazu Vergleich mit `docs/design/mockups/v2/*.html` und `studiya-player-v2.html`.
  - Ergebnis in `review/anti-slop-v2.md`: je Punkt bestanden / behoben.
  - Zusätzlich die chinesischen Inhalte gegenlesen: Hanzi, Pinyin, Tonzeichen, Sandhi-Konvention und russische Übersetzungen.
- [ ] **Step 5:** `npm test` und `npm run build` → PASS
- [ ] **Step 6: Commit** `test: Qualitäts- und Prinzipienprüfung für v2`

---

### Task 19: Veröffentlichung unter /golos/v2/

**Files:**
- Modify: `scripts/deploy-pages.mjs`, `src/app/PrototypePanel.tsx` (Link zum Styleguide bleibt), `docs/design/mockups/README.md` (unverändert lassen)
- Test: manuell + Prüfbefehle

**Interfaces:**
- Produces: `npm run deploy` veröffentlicht `dist/` nach `gh-pages:/v2/`

- [ ] **Step 1: Deploy-Skript umstellen**
  - `ghpages.publish('dist', { dest: 'v2', add: true, dotfiles: true, message: 'deploy: Sprechtrainer v2 …' })`
  - Abschlussmeldung `https://dsgngee.github.io/golos/v2/`
- [ ] **Step 2: Vorher-Stand sichern:** `git fetch origin gh-pages` und `git ls-tree --name-only origin/gh-pages` notieren. Erwartet: die Dateien des alten Prototyps im Wurzelverzeichnis.
- [ ] **Step 3: Rückfrage an den Designer**, bevor veröffentlicht wird. Der Push geht auf ein öffentliches Repository und eine öffentliche Seite. Erst nach seinem Okay: `npm run deploy`.
- [ ] **Step 4: Prüfen**
  - `git fetch origin gh-pages` und `git ls-tree --name-only origin/gh-pages` → die alten Wurzeldateien sind unverändert, `v2` ist neu
  - `curl -sI https://dsgngee.github.io/golos/` und `…/golos/v2/` → beide `200` (GitHub Pages kann 1–2 Minuten brauchen)
  - `…/golos/v2/#styleguide` lädt
- [ ] **Step 5: iPhone-Prüfung durch den Designer** (Erfolgskriterien 1 und 2): Link in Safari öffnen, Mikrofon erlauben, eine Sitzungsphrase komplett, «Я» anhören, Prototyp-Menü → «Следующий день». Seine Rückmeldung abwarten.
- [ ] **Step 6: Commit** `chore: Deploy des Sprechtrainers nach /golos/v2/`, dann `git push -u origin trener` (nach Okay des Designers)
