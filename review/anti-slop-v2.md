# Anti-Slop-, Qualitäts- und Inhaltsprüfung – golos v2 (Sprechtrainer)

**Datum:** 2026-12-10 · **Grundlage:** Skill `avoiding-ai-website-slop` (Gold-Standard-Loop, Copy-Checkliste), Spec `docs/superpowers/specs/2026-12-10-golos-trener-design.md` (2.1, 4.x, 6.x)
**Gold-Standard:** `docs/design/mockups/studiya-player-v2.html` (Look B «Студия») und die v2-Mockups `docs/design/mockups/v2/sitzung-layout.html`, `dialog-layout.html`, `fortschritt-karte.html`, `varianten-schalter.html`
**Screenshots:** `review/screenshots-v2/iphone-390-chromium/` (typografisch maßgeblich), dazu `iphone-375/` und `iphone-430/` (WebKit). Nicht eingecheckt, entstehen mit `e2e/quality.spec.ts`.

## Automatische Prüfung

`npx playwright test e2e/quality.spec.ts e2e/principles.spec.ts --project=iphone-375 --project=iphone-430 --project=iphone-390-chromium`

**Qualitätssuite** (`e2e/quality.spec.ts`), 50 Screens × 3 iPhone-Projekte:

| Prüfung | Ergebnis |
|---|---|
| kein horizontaler Überlauf (375 / 390 / 430 px) | bestanden |
| kein abgeschnittener Text in Buttons, Tabs, Radios, Überschriften | bestanden |
| Touch-Ziele ≥ 44 × 44 px | bestanden |
| offene Sheets liegen oben (Hit-Test) | bestanden |
| axe WCAG 2 A/AA (ohne `[data-decor]`) | bestanden |

**Prinzipien** (`e2e/principles.spec.ts`, Projekt `iphone-390-chromium`), dieselben 50 Screens:

| Prüfung (Spec 2.1) | Ergebnis |
|---|---|
| Sitzung vor `analysis`/`reveal`: kein sichtbares Pinyin mit Tonzeichen; bei neuen Phrasen auch keine Übersetzung | bestanden (Kontext, Hören, Versuch neu/Wiederholung, «не расслышали», Mikrofon verweigert) |
| Wo ein Klon-Audio-Knopf sichtbar ist, ist das Mikrofon sichtbar | bestanden; bewusst ausgenommen: Analyse einer Stelle (Minimalpaare nur zum Hören, Spec 6.7) und «Голос и приватность» (Hörprobe, Spec 6.8). Die Leiste «Клон» selbst ist nie ausgenommen. |
| keine Serien, Streaks, Punkte, kein «ура»/«молодец» (Text und `aria-label`) | bestanden; Regex am Wortanfang verankert, sonst trifft «температура» aus dem Beispieltext |
| Vollbild-Abläufe: Dock `inert` und nicht fokussierbar; auf Tab-Screens bedienbar | bestanden |

Neu in `e2e/screens.ts`: `session-listen` (Schritt «Слушаем»). Das Projekt `iphone-390-chromium` hat jetzt ein Fake-Mikrofon mit durchgehendem Ton (`e2e/fixtures/tone.wav`); die Dialog-Screens nehmen dort echt auf, in WebKit weiter über «Продолжить без записи».

## Gold-Standard-Vergleich

Kriterien: Papier/Schwarz, genau ein Akzent (Orange nur für Mikrofon, Fortschritt, aktuellen Schritt, schwierige Stellen, kleine Status-Labels), Onest 800 für Titel, Mono für Zähler/Labels, invertierte Karten, schwebendes Dock, keine Verläufe/Glas/generischen Karten, Prototyp-Elemente gestrichelt in `muted`.

| Screen | Ergebnis | Anmerkung |
|---|---|---|
| Сегодня (alle Zustände) | bestanden | entspricht `sitzung-layout.html` links: invertierte Sitzungskarte, Mono-Label in Akzent, Ring, Schnellzugriffe als Zeilen |
| Sitzung: Kontext, Hören, Versuch, Aufdecken | bestanden | feste Bühne wie Variante A; verdeckte Teile als «Покажем после попытки» |
| Sitzung: Разбор, Подробнее | bestanden | Chip umrandet, Tonkurve (Vorbild gestrichelt, Versuch orange), größter Fehler in einem Satz, Drei-Stufen-Zeichen |
| Sitzung: Исправление | behoben | «▶ медленно» und Minimalpaar trugen kein Label «клон» (Spec 4.4) → CloneTag ergänzt, ohne Klon «образец» |
| Sitzung: Plan, Abschluss | bestanden | kein Konfetti, keine Punkte; «Сессия завершена», Plan nach Terminen |
| Passive Wiederholung | behoben | Hinweis jetzt im Wortlaut der Spec 6.4 («Можно выключить экран — слушайте в наушниках»); der alte Satz versprach Wiedergabe ohne Bildschirm |
| Dialog (Zug, Klon, Analyse-Sheet, Ende) | bestanden | wie `dialog-layout.html` Variante A: graue Partnerblase mit «собеседник», schwarze Klonblase mit «клон», orange umrandeter Zug |
| Прогресс A/B/C, Все звуки | bestanden | wie `fortschritt-karte.html`; Variantenschalter gestrichelt, ohne Orange |
| Analyse einer Stelle | bestanden | Minimalpaar-Pillen mit «клон»; Name jetzt «háng клон» statt «hángклон» (Screenreader) |
| Дневник | behoben | «с сегодня» / «с вчера» → «с сегодняшнего дня» / «со вчерашнего дня» |
| Курс, Szenarien, Material hinzufügen | bestanden | `PrototypeHint` gestrichelt für die Beispiel-Abkürzungen |
| Профиль, Stimme, Ziel, Lösch-Sheet | bestanden | Löschen über `.destructive` (Entscheidung des Controllers, geht an den Designer) |
| Onboarding (alle Schritte, Mikrofon verweigert) | bestanden | ehrlicher Satz klein unter dem Nutzen, Fortschrittsbalken |

## Textprüfung (Copy-Checkliste)

Checkliste: keine KI-Signalwörter (russische Entsprechungen von *unlock, seamless, revolutionize, empower …*: «легко», «мгновенно», «уникальный», «революционный», «бесшовно», «откройте для себя» – keine gefunden), konkrete statt abstrakte Aussagen, handlungsspezifische CTAs, kein gleichförmiger Gedankenstrich-Rhythmus, Anrede «вы», kein Lob-Feuerwerk (einziges Ausrufezeichen in Lerninhalten: «Здравствуйте!», «до свидания!»).

| Befund | Vorher | Nachher |
|---|---|---|
| Grammatik im Tagebuch | «с сегодня», «с вчера» | «с сегодняшнего дня», «со вчерашнего дня» (Datum bleibt «с 8 декабря») |
| Widerspruch | «…поэтому фразы звучат беззвучно» | «…поэтому фразы воспроизводятся без звука» |
| Versprechen, das der Web-Prototyp nicht hält; Abweichung von Spec 6.4 | «Экран можно выключить: фразы звучат сами» | «Можно выключить экран — слушайте в наушниках» |
| Label fehlt (Spec 4.4) | «▶ медленно», «▶ háng» ohne Label | mit «клон» bzw. «образец» |

CTAs sind konkret («Начать сессию», «Потренировать», «Повторить диалог», «К занятиям»); «Начать» im Willkommen ist der Wortlaut der Spec 6.1. Gedankenstriche erscheinen dort, wo die Spec sie vorgibt (Analyse-Sätze «háng — …», Banner, ehrlicher Satz), nicht als Rhythmus-Schema.

## Chinesische Inhalte gegengelesen

Geprüft: alle 38 Phrasen in `src/data/phrases.ts`, der Dialog «В банке» (`dialogs.ts`), die vier Stellen und das Lautraster (`progress.ts`), Onboarding-Phrase, Material-Beispiele – Hanzi, Pinyin je Silbe, Tonzeichen, Sandhi-Konvention (一/不 markiert, 3-3-Sandhi nicht markiert, `spoken: 2` an der ersten Silbe; Pause bei Satzzeichen verhindert Sandhi), Fehlersilbe je Analyse (Index passt zur Silbe), Minimalpaare und `pairHanzi` (Index 0 = richtige gesprochene Zielform, Index 1 = typischer Fehler, Sandhi-Fehlerseite `null`) sowie die russischen Übersetzungen.

| Befund | Ergebnis |
|---|---|
| Hanzi, Pinyin, Tonzeichen | keine Fehler gefunden |
| Sandhi-Konvention und `pairHanzi` | eingehalten (z. B. `['你好', null]` für `ní hǎo / nǐ hǎo`, `['不太', null]` für `bú tài / bù tài`) |
| Russische Übersetzungen | korrekt und natürlich (z. B. «Почём полкило яблок?» für 一斤) |
| «▶ медленно» las Mehrfachlesungen falsch | behoben: spricht die einsilbige Zielform des Paars (航 statt 行, 常 statt 长) |

**Offen (Ermessensfragen, nicht geändert):**
- «▶ медленно» bei Sandhi- und 不-Fehlern spricht das einzelne Zeichen (你, 不, 哪, 可, 我) im Grundton; die gesprochene Zielform ist aber 2. Ton. Die Pillen des Paars spielen die richtige Form.
- 哪里 / 这里 stehen als nǎ lǐ / zhè lǐ; Wörterbücher führen auch nǎli mit neutralem Ton.
- «Какой нужен залог?» für 押金是多少？ heißt eher „welche Kaution“; wörtlich wäre «Сколько залог?».

**Offen für den Designer:** Die russischen Texte und die chinesischen Inhalte sollte vor der Kunden-Runde einmal eine Muttersprachlerin bzw. ein Muttersprachler gegenlesen.
