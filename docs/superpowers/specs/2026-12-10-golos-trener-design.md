# golos v2 – Sprechtrainer für Chinesisch: Design des UX-Prototyps

**Datum:** 2026-12-10 · **Status:** Entwurf, wartet auf Freigabe durch den Designer
**Quellen:** Kundendokumente „Мысли заказчика.pdf“ (Markt- und Ideenanalyse) und „Во что переделать.pdf“ (Design-Briefing), Brainstorming mit dem Designer am 2026-12-10. Vorgänger: `2026-10-21-golos-ux-prototyp-design.md` (Vorlese-App, Branch `prototyp`).

Markierungen: **[Entscheidung Designer]** = vom Designer so festgelegt. **[Vorschlag Claude, bestätigt]** = mein Vorschlag, vom Designer im Überblick bestätigt. **[Annahme Claude]** = von mir festgelegt, nicht einzeln besprochen, prüfbar. **[Dem Umsetzer überlassen]** = frei wählbar, solange die Ziele erfüllt sind.

---

## 1. Worum es geht

**Das Produkt:** Ein **persönlicher Sprechtrainer**. Die KI erzeugt Vorbild-Sprache in der Stimme des Lernenden, danach trainiert er seine eigene Aussprache. Erste Sprache: **Chinesisch (Mandarin) für Russischsprachige**. Der Kunde hat das Produkt damit neu ausgerichtet. Das Vorlesen von Büchern und Texten nennt das Briefing ausdrücklich „altes Positionieren“.

**Warum:** Laut „Production Effect“ merkt man sich, was man selbst laut ausspricht, besser als Gelesenes. Den Klon nur zu **hören**, wirkt schwächer als selbst zu sprechen. Der Klon ist deshalb **Vorbild und Motivation, kein Ersatz fürs Sprechen**. Der Lernkreislauf lautet: Text → eigene Stimme → aktives Nachsprechen → Prüfung der Aussprache → Wiederholung in Abständen.

**Zielgruppe der ersten Version:** Russischsprachige von 18 bis 35 Jahren, die sich auf HSK 1–3 vorbereiten oder nach China ziehen. Viele lernen zum ersten Mal Chinesisch und haben Angst vor den Tönen. Antrieb sind Prüfung, Umzug oder Arbeit. Sie üben abends am Telefon, 10–15 Minuten, mit Kopfhörern. Das Hören von Fachliteratur (Anwendungsfall des Kunden im ersten Gespräch) fällt weg. **[Entscheidung Designer]**

**Dieses Dokument beschreibt den UX-Prototyp, nicht die App:**
- Es ist wieder ein **Wegwerf-Prototyp im Code**, der zeigt, wie sich die App anfühlt, und an dem UX und UI besser werden. Der Code wandert nicht in die echte App.
- Erhalten bleiben sollen die **Designentscheidungen**: Tokens, Komponenten, Abläufe, Screens.
- Er zeigt die **ganze Vision** der Screen-Map aus dem Briefing, nicht nur das MVP. **Ausgenommen** sind der Kindermodus sowie Abo, Limits und Freemium. **[Entscheidung Designer]**

**Wer ihn benutzt:** der Designer zum Iterieren und der Kunde, der ihn per Link auf dem iPhone durchklickt.

## 2. Ziele, Nicht-Ziele, Anti-Ziele

### Ziele
1. Alle Abläufe aus Abschnitt 6 lassen sich auf dem iPhone **ohne Sackgasse durchklicken**.
2. Die **Lernschleife ist spürbar**: Vorbild hören, selbst sprechen, sich selbst anhören, Analyse. Das funktioniert mit **echtem Ton** (Abschnitt 8.3).
3. Die **Prinzipien aus dem Briefing** sind in jedem Screen sichtbar eingehalten (Abschnitt 2.1).
4. Der Prototyp **fühlt sich wie eine native iOS-App** an und bleibt durchgehend im Look **B «Студия»**.
5. Designentscheidungen sind **übertragbar**: eine zentrale Token-Datei und eine Styleguide-Seite, ergänzt um die neuen Bausteine.
6. Für die Aussprachekarte lassen sich **drei Varianten vergleichen** (Abschnitt 6.7). **[Entscheidung Designer]**

### 2.1 Prinzipien aus dem Briefing (verbindlich)
1. **Erst erinnern, dann Hinweis.** Die Oberfläche zeigt die Lösung erst nach dem eigenen Versuch.
2. **Neben „Klon anhören“ steht immer „selbst sprechen“.** Das Mikrofon wird nie versteckt.
3. **Mikrositzung:** 5–10 neue Phrasen, 10–15 Minuten, in einem durchgehenden Ablauf.
4. **Keine Strafe fürs Aussetzen.** Der Ton ist sanft, es gibt keine Serien, keine Streaks und kein „Sie haben Ihre Serie verloren“.
5. **Fortschritt sieht und hört man.** Aussprachekarte und Audio-Tagebuch sind eigene Bereiche.
6. **Wissenschaftlich ehrlich.** Nirgends steht ein Versprechen wie „lernen Sie die Sprache, indem Sie sich nur zuhören“.

### Nicht-Ziele
- Kein Backend, kein echtes Klonen, keine echte Aussprachebewertung. Die Analyse ist **vorbereitet** (Abschnitt 8.3).
- Kein Kindermodus, kein Abo, keine Limits und keine Paywall. **[Entscheidung Designer]**
- Kein freies Gespräch mit der KI. Der Dialog folgt einem festen Drehbuch. **[Vorschlag Claude, bestätigt]**
- Kein echtes Einlesen von Dateien. Eigene Materialien liefern vorbereitete Beispiele.
- Keine weiteren Oberflächensprachen außer Russisch, kein Android-spezifisches Design.
- Keine Produktionsqualität im Code.
- Wiedergabe bei gesperrtem Bildschirm ist im Web nicht machbar. Die passive Wiederholung (6.4) **deutet** den Modus „ohne Bildschirm“ deshalb nur an.

### Anti-Ziele (Misserfolg, auch wenn alles funktioniert)
- Wirkt verspielt wie Duolingo: Flammen, Serien, Konfetti, Maskottchen, Punkte, Ranglisten.
- Das Mikrofon tritt hinter „Klon anhören“ zurück. Damit wäre die USP „aktives Nachsprechen“ verfehlt.
- Texte versprechen Lernerfolg durch bloßes Zuhören.
- Bewertungen wirken streng oder beschämend, etwa mit rotem „Falsch“ oder schlechten Prozentwerten.
- Sieht nach generischer KI-App aus, fühlt sich nach Website an, russische Texte klingen übersetzt oder sprengen die Layouts. Diese Punkte gelten wie im Vorgänger.

## 3. Rahmenbedingungen

Übernommen aus dem Vorgänger (dort Abschnitt 3): Entwicklung unter Windows, Web-Technik, iPhone-Breiten 375–430 pt mit Safe Areas. Barrierefreiheit von Anfang an: WCAG AA, Touch-Ziele ≥ 44 pt, skalierbarer Text, russische `aria-label`, `prefers-reduced-motion`. Bei Konflikt gewinnt die Barrierefreiheit.

Neu:
- **Oberfläche Russisch, Lerninhalt Chinesisch.** Phrasen erscheinen als **Hanzi** (vereinfachte Schriftzeichen), **Pinyin mit Tonzeichen** (ā á ǎ à, ü, ǚ) und **russischer Übersetzung**. **[Entscheidung Designer]**
- **Bedienung mit einer Hand und mit Kopfhörern:** Alle Hauptaktionen der Sitzung liegen in der unteren Daumenzone.
- **Information nie nur über Farbe:** Töne und Bewertungen tragen immer auch Form oder Text, wegen Farbsehschwäche (siehe 4.3).
- **Mikrofon:** Es braucht HTTPS, das GitHub Pages bietet. Im Claude-Artifact kann das Mikrofon gesperrt sein. Deshalb wird **GitHub Pages zur Hauptadresse** (8.5).

## 4. Visuelle Richtung

**B «Студия» bleibt** mit allen Tokens, Typografie und Formen aus dem Vorgänger (Abschnitt 4.1–4.3): hell, dunkel und `night`. **[Entscheidung Designer]** Die Akzent-Regel gilt weiter: genau **ein** Akzent (Signal-Orange), nur für Signale, nie dekorativ.

### 4.1 Neu: Schrift für Chinesisch
- **Noto Sans SC** (Google Fonts) für Hanzi, 400/500. **[Entscheidung Designer]**
- **Pinyin** wird in Onest gesetzt, **falls** Onest alle Tonzeichen sauber darstellt (ā á ǎ à ē é ě è ī í ǐ ì ō ó ǒ ò ū ú ǔ ù ǖ ǘ ǚ ǜ ü). Das prüft der Umsetzer mit einem Musterblock in der Styleguide-Seite. Fehlen Zeichen, wird Pinyin in einer Schrift mit vollständigem Latin Extended gesetzt, die zum Look passt. **[Dem Umsetzer überlassen]**

### 4.2 Neu: Tonkurve
- Sie ist der **Hauptträger** für Töne, Farbe unterstützt nur. Es gibt keine vier Tonfarben. **[Entscheidung Designer]**
- **Vorbild** (Klon): `ink`, gestrichelt, 2 pt. **Eigener Versuch:** `accent`, durchgezogen, 2,4 pt. Unter der Kurve stehen die Silben in Pinyin.
- Die **Silbe mit dem größten Fehler** ist hinterlegt (`accent` mit ~12 % Deckkraft) und in der Pinyin-Zeile als `accent-text-on-light` hervorgehoben.
- Die Kurve hat ein Textäquivalent für Screenreader, zum Beispiel „Слог háng: тон должен подниматься, у вас он падает“.
- Tonsymbole für die vier Töne als kleine Linien: ¯ ˊ ˇ ˋ als Kurve gezeichnet (siehe `v2/fortschritt-karte.html`).

### 4.3 Neu: Bewertung in drei Stufen
Es gibt keine Punkte und keine Prozent für die Aussprache. **[Entscheidung Designer]**

| Stufe | Text | Zeichen | Farbe |
|---|---|---|---|
| gut | «Отлично» / auf der Karte «уверенно» | voller Punkt | `ink` |
| üben | «Доработать» / «неуверенно» | halber Punkt | `ink` |
| schwierige Stelle (Karte) | «трудно» | Ring | `accent` |
| nicht erkannt | «Не расслышали» | – | `muted` |

In der Sitzung erscheint die Bewertung als umrandeter Chip mit Text. Orange markiert nur die schwierige Stelle, nie „falsch“.

### 4.4 Neu: Kennzeichnung «клон»
- Jedes Audio, das der Klon spricht, trägt das kleine Mono-Label **«клон»** (JetBrains Mono, Großbuchstaben, dünner Rahmen in `currentColor`). Das gilt in Sitzung, Dialog, Abschluss, Onboarding, Tagebuch und passiver Wiederholung. **[Entscheidung Designer]**
- Solange kein Klon existiert, spricht eine Systemstimme mit Label **«образец»**. **[Vorschlag Claude, bestätigt]**
- Der Gesprächspartner im Dialog trägt das Label **«собеседник»**.

### 4.5 Neu: Prototyp-Elemente
Alles, was nur zum Prototyp gehört, sieht so aus wie `PrototypeHint` im Vorgänger: **gestrichelter Rand 1,5 pt in `muted`, JetBrains Mono, grau**, kein Orange. Die App selbst verwendet nie gestrichelte Ränder.
- **Variantenschalter** (6.10): Pille «ВАР A B C» neben dem Screen-Titel. Sichtbar ist sie etwa 26 pt hoch, die Tippfläche ist trotzdem ≥ 44 pt (unsichtbares Padding). **[Entscheidung Designer]** (Position), Tippfläche **[Annahme Claude]**
- Abkürzungen wie „Beispiel einfügen“ nutzen `PrototypeHint`.

## 5. Informationsarchitektur

**Tab-Dock (4):** **Сегодня** · **Курс** · **Прогресс** · **Профиль** **[Entscheidung Designer]**

| Bereich | Inhalt |
|---|---|
| Erststart | Onboarding (6.1) |
| Сегодня | Sitzungskarte, passive Wiederholung, drei Schnellzugriffe (6.2) |
| Курс | Mein Kurs · Szenarien · KI-Dialog · Eigene Materialien (6.5) |
| Прогресс | Umschalter «Карта · Дневник», Bereitschaft für HSK (6.7) |
| Профиль | Stimme und Privatsphäre · Ziel und Niveau · Einstellungen · Prototyp-Menü (6.8) |
| **Vollbild über dem Dock** | Sitzung (6.3) · passive Wiederholung (6.4) · KI-Dialog (6.6) · Analyse einer Stelle (6.7) · Ablauf „Material hinzufügen“ (6.5) |

Vollbild-Abläufe blenden das Dock aus und haben oben links ×. Beim Schließen einer Sitzung, die schon begonnen hat, fragt ein Sheet: «Закончить сессию? Прогресс сохранится». **[Annahme Claude]**

## 6. Abläufe und Screens

### 6.1 Onboarding  **[Vorschlag Claude, bestätigt]**
1. **Willkommen:** Ein Satz zum Nutzen, darunter ehrlich und klein: «Слушайте материал своим голосом для повторения; для максимального запоминания — проговаривайте вслух». CTA «Начать».
2. **Ziel:** HSK · Переезд в Китай · Работа · Повседневные диалоги. Bestimmt «Мой курс».
3. **Niveau:** HSK 1 · HSK 2 · HSK 3, dazu der Hinweis «Если учите впервые — HSK 1».
4. **Einwilligung zur Verarbeitung der Stimme**, *vor* der Aufnahme (im Briefing steht sie am Ende). Kurz erklärt: wofür die Stimme dient, dass jedes Klon-Audio ein Wasserzeichen trägt und dass man alles jederzeit löschen kann. Checkbox und «Согласен(-на)». Wer ablehnt, kann mit «образец» weitermachen.
5. **Aufnahme 5–10 s:** ein kurzer russischer Vorlesetext. Die Pegelanzeige ist echt, ebenso die Mikrofon-Erlaubnis. Abgedeckte Zustände: Erlaubnis nicht erteilt, Aufnahme, zu leise (echter Pegel unter einer Schwelle), Fehler.
6. **«Создаём ваш голос…»** dauert simuliert etwa 3 s.
7. **«Ваш голос готов»:** Der Klon spricht eine erste chinesische Phrase (Label «клон»), zum Beispiel 你好，我叫… CTA «К занятиям» führt zu «Сегодня».
- **Nach dem Onboarding gleich der „erfahrene“ Zustand.** **[Entscheidung Designer]** Man landet nicht an einem ehrlichen ersten Tag, sondern in einem vorbereiteten Stand, als nutze man die App seit einigen Wochen: Kurs bei Lektion 4 von 12, fällige Wiederholungen, gefüllte Aussprachekarte, Tagebuch-Einträge der letzten Tage, Bereitschaft 60 %. Dass das für einen neuen Nutzer unlogisch ist, ist für den Prototyp akzeptiert, so wie die volle Bibliothek im Vorgänger. Ziel und Niveau aus dem Onboarding werden trotzdem übernommen (siehe 6.5).
- **«Позже»** ist ab Schritt 4 möglich. Dann gilt der Zustand „Klon nicht erstellt“: In der App spricht «образец», und auf «Сегодня» erscheint eine dezente Zeile «Создайте свой голос».

### 6.2 Сегодня  **[Vorschlag Claude, bestätigt]** – Referenz `v2/sitzung-layout.html` (links)
- Titel «Сегодня» mit Mono-Datum rechts («чт, 10 дек»).
- **Sitzungskarte** (invertierte Fläche wie die frühere Weiterhören-Karte): Mono-Label «Сессия · 12 мин» in Akzent, Titel (zum Beispiel «Переезд: в банке»), Meta «6 новых фраз · 4 повторения» und ein **Fortschrittsring** («3/10»). CTA «Начать», nach dem Start «Продолжить».
- Darunter, schlicht: **«Повторить на слух · N мин»** für die passive Wiederholung (6.4). Die Minuten werden aus der Auswahl des Tages berechnet. Gibt es nichts zu wiederholen, steht dort nur «Повторить на слух».
- **Schnellzugriffe** als Listenzeilen: Курс «Переезд в Китай» (Урок 4 из 12) · Аудио-дневник · Карта произношения (2 трудных места).
- **Sitzung erledigt:** Die Karte zeigt «На сегодня всё» und wann die nächste Wiederholung ansteht. Eine zweite Sitzung lässt sich freiwillig starten («Ещё 5 фраз»). **[Annahme Claude]**
- **Ausgelassener Tag:** Statt der Karten-Meta steht «С возвращением. Начнём с короткого повторения», ohne Hinweis auf verpasste Tage oder Serien.

### 6.3 Sitzung – der Kern  **[Entscheidung Designer: Variante A «Feste Bühne»]** – Referenz `v2/sitzung-layout.html` (Mitte)

**Rahmen (bei allen Schritten gleich):**
- Oben stehen ×, Mono «Фраза 3 / 10» und ein **Schrittbalken aus 7 Teilen** (erledigt `ink`, aktuell `accent`, offen `line`), darunter Mono-Label des Schritts in Akzent («4 · Разбор»).
- **Bühne:** Situation (Mono, `muted`, zum Beispiel «В банке · открыть счёт»), darunter die Phrase (Hanzi groß, Pinyin, Übersetzung, je nach Schritt verdeckt) und ein **Wechselfeld**, das je Schritt den Inhalt tauscht.
- **Feste Leiste unten:** **«Клон»** (▶, mit Label «клон») · **Mikrofon** (76 pt, orange, Mitte) · **«Я»** (▶ eigene letzte Aufnahme, ausgegraut, solange es keine gibt). Sie ist immer sichtbar. Damit ist Prinzip 2 erfüllt.
- Die Bühne verwandelt sich ohne Screen-Wechsel. Übergänge sind ruhig (Überblenden oder leichtes Schieben), bei `prefers-reduced-motion` gibt es keine Bewegung.
- **Aufnahme:** einmal tippen zum Starten, nochmal tippen zum Stoppen, automatischer Stopp nach 8 s. Während der Aufnahme pulsiert die Mikrofon-Taste dezent und zeigt den echten Pegel. **[Annahme Claude]**

**Reihenfolge einer Sitzung:** erst die fälligen **Wiederholungen**, dann die **neuen Phrasen** (5–10). **[Vorschlag Claude, bestätigt]**

**Neue Phrase:** **[Vorschlag Claude, bestätigt]**
1. **Situation:** ein Satz Kontext, CTA «Дальше».
2. **Hören:** Der Klon spricht die Phrase (automatisch einmal, danach über «Клон»). Die Hanzi sind sichtbar, **Pinyin und Übersetzung verdeckt** (als Fläche «Покажем после попытки»). **[Entscheidung Designer]**
3. **Nachsprechen nach Gehör:** Das Mikrofon ist hervorgehoben, Hinweis «Повторите вслух».
4. **Aufdecken und Analyse:** Pinyin und Übersetzung erscheinen. Das Wechselfeld zeigt den Bewertungs-Chip, die **Tonkurve** (Vorbild gegen Versuch) und **nur den größten Fehler** in einem Satz, zum Beispiel «háng — тон должен идти вверх, а у вас он падает». **«Подробнее»** klappt Rhythmus, Laute, Intonation, Flüssigkeit und Vollständigkeit auf, je eine Zeile mit Drei-Stufen-Zeichen. **[Entscheidung Designer]**
5. **Mikrokorrektur (20–40 s):** nur die Fehlerstelle. Der Klon spricht die Silbe langsam, dazu kommt ein **Minimalpaar** zum Hören (háng / hàng). Der Nutzer spricht die Silbe 2–3 Mal, jeweils mit kurzer Rückmeldung. Unauffälliger Hinweis «≈ 30 сек». Bei «Отлично» in Schritt 4 entfällt dieser Schritt.
6. **Endprüfung:** die ganze Phrase noch einmal. Ergebnis als Chip. Bei erneutem «Доработать» gibt es keine Schleife ohne Ende, sondern: «Вернёмся к этой фразе завтра».
7. **Nächste Wiederholung:** Mono-Zeile «Следующее повторение: завтра». Weiter zur nächsten Phrase.

**Wiederholung:** **[Vorschlag Claude, bestätigt]**
1. **Situation und russische Bedeutung** als Stichwort: «Скажите по-китайски: Я хочу оформить банковскую карту». Hanzi, Pinyin und Klon sind verdeckt.
2. **Selbst sprechen aus dem Gedächtnis.** «Клон» ist sichtbar, aber als Hinweis beschriftet («Подсказка»). Wer ihn vor dem Versuch nutzt, bekommt kein «Отлично», höchstens «Доработать». **[Annahme Claude]**
3. **Aufdecken:** Der Klon spricht, Hanzi und Pinyin erscheinen.
4.–7. wie bei der neuen Phrase.

**Wiederholungsabstände:** 1 Tag → 3 Tage → 1 Woche → 2 Wochen → 1 Monat → 3 Monate. «Отлично» bei der Endprüfung rückt eine Stufe vor, «Доработать» setzt auf 1 Tag zurück. **[Annahme Claude]**

**Der Plan läuft wirklich über die Zeit.** **[Entscheidung Designer]** Was man heute übt, kommt an seinem Termin als Wiederholung zurück. Der Prototyp hat dafür eine eigene **Prototyp-Uhr**: das echte Datum plus eine Verschiebung in Tagen, gespeichert wie der übrige Zustand. Der Eintrag «Следующий день» im Prototyp-Menü (6.9) stellt sie einen Tag vor. Danach berechnet «Сегодня» die fälligen Wiederholungen neu, und das Datum oben rechts sowie die Gruppen im Tagebuch («Сегодня», «Вчера») folgen der Prototyp-Uhr. Auch der vorbereitete Startzustand besteht aus Phrasen mit Terminen, nicht aus fest eingetragenen Zahlen.

**Abschluss der Sitzung:** **[Vorschlag Claude, bestätigt]**
- «Сессия завершена», Mono-Meta «10 фраз · 13 мин».
- **Schwierigste Stelle** mit «▶ до / ▶ после» (erste und letzte eigene Aufnahme dieser Sitzung).
- **Plan:** Phrasen gruppiert nach nächstem Termin («Завтра · 3», «Через 3 дня · 5», «Через неделю · 2»).
- CTA «Готово». Keine Serie, keine Punkte, kein Konfetti.

**Zustände in der Sitzung:** Mikrofon nicht erlaubt (Bühne erklärt, wie man es in den iOS-Einstellungen erlaubt; «Клон» bleibt nutzbar). Fehler bei der Aufnahme. **Nicht erkannt** (echte Stille oder zu leise: «Не расслышали. Попробуйте ближе к микрофону»). Kein Netz (6.9).

### 6.4 Passive Wiederholung „ohne Bildschirm“  **[Vorschlag Claude, bestätigt]**
- Start über «Повторить на слух · 6 мин» auf «Сегодня».
- Dunkler, reduzierter Screen auf Basis des **Gute-Nacht-Players** (`night`-Tokens) mit großen Knöpfen: Pause/Weiter, ±1 Phrase, Fortschrittslinie, Titel. Label «клон» sichtbar.
- **Ablauf je Phrase:** Der Klon spricht die Phrase. Dann folgt eine **Pause zum lauten Nachsprechen** (etwa das 1,5-Fache der Phrasenlänge, mit einem dezenten Hinweis «Повторите вслух»). Danach die nächste Phrase. Es gibt **keine Aufnahme und keine Analyse**.
- Ein kleiner Hinweis erklärt: «Можно выключить экран — слушайте в наушниках». Im Prototyp läuft die Wiedergabe nur bei eingeschaltetem Bildschirm. Das ist eine Grenze des Webs.
- **Quelle der Phrasen** **[Entscheidung Designer, 2026-12-11]**: Standard ist die **Auswahl des Tages**: zuerst die heute fälligen Wiederholungen, dann die zuletzt gelernten Phrasen, höchstens 12. Daneben lässt sich gezielt ein Inhalt wiederholen, etwa ein vorbereitetes Skript vor einem Bewerbungsgespräch:
  - **Einstieg am Inhalt:** Auf Material- und Szenarioseite steht unter den aktiven Aktionen «Повторить на слух · N мин». In der Lektionsliste hat jede offene Lektion einen Kopfhörer-Knopf (44 pt, Label «Повторить на слух: <Lektion>»). Gesperrte Lektionen haben keinen.
  - **Quellenzeile im Player:** Unter dem Titel zeigt der Player die Quelle («Подборка на сегодня ⌄»). Ein Tipp öffnet das Sheet «Что повторить?» mit der Auswahl des Tages oben und den Gruppen МОЙ КУРС (Lektionen bis zur aktuellen) · СЦЕНАРИИ · СВОИ МАТЕРИАЛЫ, je mit Phrasenzahl. Quellen ohne Phrasen erscheinen nicht. Die gewählte Quelle trägt ein Häkchen. Ein Wechsel bricht die laufende Phrase ab und startet die neue Liste von vorn.
  - **Ein gewählter Inhalt läuft vollständig** in seiner Reihenfolge, ohne die Obergrenze von 12.
  - **Dauer:** Unter der Quelle steht Mono «6 фраз · 1 мин». Berechnet wird sie aus Sprechdauer (im eingestellten Tempo) plus Pause, aufgerundet auf ganze Minuten.
  - **Ehrlichkeit:** Enthält die Liste Phrasen, die noch nie in einer Sitzung gesprochen wurden, steht klein darunter «Не все фразы вы уже проговаривали в сессии — так запоминается слабее». Gesperrt wird nichts.
  - **Kein Einfluss auf den Wiederholungsplan:** Ohne Aufnahme gibt es keine Bewertung. Die passive Wiederholung rückt keine Phrase vor.
  - **Ohne Netz** bleiben bei einem gewählten Inhalt nur Phrasen, die man schon gesprochen hat, wie in Sitzung und Übungen. Bleibt nichts übrig, fehlt der Knopf am Inhalt, und im Player steht ein Hinweis.
  - **Leere Auswahl des Tages:** Die Quellenzeile bleibt sichtbar, der Hinweis verweist auf Lektion, Szenario oder Material.

### 6.5 Курс  **[Vorschlag Claude, bestätigt]**
Aufbau des Tabs:
- **МОЙ КУРС:** zum Beispiel «Переезд в Китай» mit Fortschritt «урок 4 / 12». Öffnet die Liste der Lektionen. Eine Lektion ist eine Sitzung mit festen Phrasen.
- **СЦЕНАРИИ:** В банке · Аренда квартиры · У врача · Собеседование · HSK 1 · HSK 2 · HSK 3. Ein Szenario öffnet eine Detailseite: Kurzbeschreibung, Phrasen (Anzahl, Liste nur Russisch, um Prinzip 1 nicht zu verletzen), «Начать сессию» und, falls vorhanden, «Диалог».
- **ДИАЛОГ С ИИ:** Einstiege zu den Dialogen. Im Prototyp gibt es mindestens **«В банке»** vollständig. **[Annahme Claude]** (Anzahl)
- **СВОИ МАТЕРИАЛЫ:** vorhandene Materialien (zum Beispiel «Конспект „Числа и деньги“ · 18 фраз») und **«+ Добавить материал»**.

**Ziel und Niveau → Kurs:** **[Annahme Claude]**
- «Переезд в Китай» wird vollständig ausgearbeitet.
- Für die anderen drei Ziele (HSK, Работа, Повседневные диалоги) gibt es Kursname und Lektionsliste (12 Titel). Ihre ausgearbeiteten Lektionen nutzen dieselben Phrasen.
- Das gewählte Niveau steuert die Anzeige «Готовность к HSK N». Die Auswahl der Phrasen hängt nicht vom Niveau ab.
- Eine Änderung in Профиль → Цель и уровень wirkt sichtbar auf «Мой курс» und die Bereitschaftsanzeige.

**Ablauf „Material hinzufügen“:** **[Entscheidung Designer: Sprache wird erkannt, beide Wege]**
1. **Quelle:** Text einfügen · Datei (simuliert). Zwei `PrototypeHint`-Abkürzungen: «Пример: китайский текст» und «Пример: русский текст».
2. **Erkennung:** Die App erkennt die Sprache und sagt sie an: «Распознан китайский текст» bzw. «Распознан русский текст — переведём на китайский».
3. **Prüfen der Phrasenliste:** je Phrase Hanzi, Pinyin, Übersetzung. Phrasen lassen sich entfernen oder bearbeiten. Beim russischen Weg trägt jede Phrase den Hinweis «перевод — проверьте».
4. **Name** (Vorschlag automatisch) → **«Материал готов»**. Er erscheint in der Liste, seine Phrasen können in künftige Sitzungen einfließen.

### 6.6 KI-Dialog  **[Entscheidung Designer: Variante A «Chat-Verlauf»]** – Referenz `v2/dialog-layout.html` (links)
- Vollbild mit × und Mono «Диалог · В банке · 2 / 5».
- **Festes Drehbuch** mit 5 Wechseln. **[Vorschlag Claude, bestätigt]**
- **Gesprächspartner:** graue Blase (`#E4E1DA`, als Token anzulegen) mit Label «собеседник» bzw. der Rolle («Сотрудник»). Hanzi und Übersetzung sind sichtbar. Er spricht automatisch, eine Systemstimme, die sich vom «клон» unterscheidet (andere Stimme oder Tonhöhe, **[Dem Umsetzer überlassen]**).
- **Eigener Zug:** ein orange umrandeter Block «Ваша очередь» mit russischem Stichwort («Вот, пожалуйста») und dem Hinweis «Послушайте клон, затем скажите сами». Erst spricht der **Klon vor** (schwarze Blase mit «клон», Hanzi), **dann spricht der Nutzer selbst** (umrandete Blase mit Wellenform und Bewertungs-Chip). **[Entscheidung Designer]**
- Ein Tipp auf den Chip öffnet die Analyse dieser Replik als Sheet (Tonkurve, größter Fehler).
- Die Leiste unten ist **dieselbe wie in der Sitzung** (Клон · Mikrofon · Я).
- **Ende:** kurze Zusammenfassung wie nach einer Sitzung (schwierigste Stelle, «Повторить диалог», «Готово»).

### 6.7 Прогресс  – Referenz `v2/fortschritt-karte.html`
Oben in allen Varianten: Titel «Прогресс» mit **Variantenschalter** (nur sichtbar, solange «Карта» gewählt ist), Segment-Umschalter **«Карта · Дневник»**, darunter **«Готовность к HSK 2»** als Linie mit Punkt (wie die Fortschrittslinie, 60 %). Die Bereitschaft wird in Prozent angezeigt, zurückhaltend formuliert. **[Vorschlag Claude, bestätigt]**

**Aussprachekarte – drei Varianten, umschaltbar:** **[Entscheidung Designer]**
- **A · Raster:** 4 Tonkacheln (Tonsymbol und Drei-Stufen-Zeichen), darunter ein Raster der Laute, die für Russischsprachige typisch schwierig sind: zh ch sh r · j q x ü · z c e -ng (der Umsetzer darf die Auswahl fachlich anpassen). Mit Legende.
- **B · Liste:** «Трудные места · 4» als Rangliste. Je Zeile: Name (zum Beispiel «2-й тон»), Beispiel mit hervorgehobener Silbe, Anzahl der Versuche, «▶ до / ▶ после». Darunter «Уже уверенно · 11» als eine Zeile.
- **C · Kombination:** 4 Tonkacheln, darunter die 3 schwierigsten Stellen mit «▶ до / ▶ после» und die Zeile «Все звуки · 15 →», die zu Raster A führt.

Ein Tipp auf einen Ton, Laut oder eine Stelle öffnet die **Analyse einer Stelle** (Vollbild): Erklärung in einem Satz, Tonkurve oder Mundstellung als Text, **Minimalpaare** zum Hören (mǎi / mài), die eigenen Aufnahmen dazu und **«Потренировать»**, eine Mini-Sitzung nur mit Phrasen dieser Stelle.

**Дневник (Audio-Tagebuch):** **[Vorschlag Claude, bestätigt]**
- Eigene Aufnahmen **nach Tagen gruppiert** («Сегодня», «Вчера», «8 декабря»).
- Je Phrase: Hanzi und Übersetzung, **«▶ первая / ▶ последняя»** zum Vergleichen, Datum der ersten Aufnahme.
- Aufnahmen aus der aktuellen Sitzung sind **echt** und abspielbar. Vorbereitete ältere Einträge haben keinen Ton. Sie spielen mit stummer, simulierter Fortschrittslinie und kleinem Hinweis «пример» (als `PrototypeHint`-Stil). **[Annahme Claude]**

### 6.8 Профиль  **[Vorschlag Claude, bestätigt]**
- **Голос и приватность:**
  - Zustand des Klons (готов · создаётся · не создан), Datum, «▶ Послушать клон».
  - «Перезаписать голос» führt zur Aufnahme aus 6.1.
  - Erklärung zum **Wasserzeichen**: «Каждое аудио клона помечено цифровым водяным знаком — так его можно отличить от настоящей записи».
  - «Удалить все мои записи» und «Удалить голос», beide rot und mit Bestätigungs-Sheet. Danach gilt der Zustand „Daten gelöscht“ (6.9).
- **Цель и уровень:** ändern wie im Onboarding.
- **Настройки:** Оформление (Светлая / Тёмная / Как в системе) · Темп образца (Медленно / Обычно) **[Annahme Claude]** · Напоминание (an/aus, Uhrzeit; sanfter Beispieltext «Есть 10 минут? Повторим пару фраз»).
- **Прототип** (gestrichelt abgesetzt, siehe 6.9).

### 6.9 Pflichtzustände und Prototyp-Menü  **[Vorschlag Claude, bestätigt]**
Alle Zustände aus dem Briefing sind gestaltet und über das Prototyp-Menü direkt erreichbar:

| Zustand | Wo sichtbar |
|---|---|
| Klon nicht erstellt / wird erstellt / fertig | Сегодня-Zeile, Профиль, Label «образец» statt «клон» |
| Mikrofon: nicht erlaubt / Aufnahme / Verarbeitung / Fehler | Sitzung, Onboarding, Dialog |
| Bewertung: отлично / доработать / не распознано | Sitzung, Dialog |
| Kein Netz bzw. Generierung nicht verfügbar | Banner: «Нет сети. Новые фразы недоступны — повторение работает». Neue Phrasen und Dialog sind gesperrt, Wiederholungen gehen. |
| Ausgelassener Tag | Сегодня (6.2) |
| Daten gelöscht | Профиль, Сегодня zeigt «Создайте свой голос», Tagebuch leer |

Leere Zustände werden ebenfalls gestaltet: leeres Tagebuch, keine eigenen Materialien.

**Prototyp-Menü** (unten im Profil, gestrichelt, wie im Vorgänger; auf dem Desktop zusätzlich neben dem iPhone-Rahmen):
- **Сбросить всё** (zurück zum Erststart)
- **Следующий день** (stellt die Prototyp-Uhr einen Tag vor, siehe 6.3) **[Entscheidung Designer]**
- Szenarien: Всё готово · Клон не создан · Клон создаётся · Микрофон запрещён · Ошибка записи · Оценка «не распознано» erzwingen · Нет сети · Пропущенный день · Данные удалены · Сессия завершена
- **Карта произношения: A / B / C** (dieselbe Wahl wie der Variantenschalter) **[Entscheidung Designer]**

### 6.10 Variantenschalter  **[Entscheidung Designer]** – Referenz `v2/varianten-schalter.html` (links)
- Kleine gestrichelte Pille **«ВАР A B C»** rechts neben dem Screen-Titel, Stil nach 4.5. Die aktive Variante ist gefüllt (`muted`-Fläche, Text `bg`).
- Er wechselt sofort die Variante des Screens, auf dem er sitzt. Die Wahl **bleibt gespeichert** (auch nach Neuladen) und ist identisch mit der Zeile im Prototyp-Menü.
- Als **allgemeiner Baustein** gebaut: Er nimmt eine Kennung und eine Liste von Varianten an und lässt sich auf jeden Screen setzen. Eingesetzt wird er vorerst nur bei der Aussprachekarte. **[Vorschlag Claude, bestätigt]**
- Er erscheint in der Styleguide-Seite unter „Prototyp-Elemente“.

## 7. Inhalte und Texte

- **Anrede «вы»**, ruhig, erwachsen, nicht verspielt. Keine Ausrufezeichen-Ketten und kein Lob-Feuerwerk. «Отлично» ist die höchste Stufe.
- **Ehrliche Formulierung**, wörtlich aus dem Briefing, an mindestens einer Stelle (Willkommen und Профиль → О приложении): «Слушайте материал своим голосом для повторения; для максимального запоминания комбинируйте с проговариванием вслух».
- **Beispielinhalte schreibt Claude** **[Entscheidung Designer]**:
  - **20–30 Phrasen auf HSK-1–2-Niveau** mit Hanzi, Pinyin (mit Tonzeichen, Tonsandhi nach der Konvention des HSK Standard Course: Änderungen bei 一 und 不 werden markiert, also yí gè, bú shì; die Änderung beim 3. Ton nicht, also nǐ hǎo. **[Annahme Claude]** Die Tonkurve des Vorbilds zeigt dagegen den **gesprochenen** Ton. Wo Schrift und Kurve abweichen, erklärt die Analyse das in einem Satz, zum Beispiel «перед 3-м тоном 3-й звучит как 2-й».), russischer Übersetzung, Situation und **vorbereiteter Analyse** (Bewertung je Versuch, Fehlersilbe, Erklärungssatz, Minimalpaar).
  - Kurs «Переезд в Китай» (12 Lektionen, davon 1–2 mit Inhalt), 7 Szenarien (mindestens 2 mit Inhalt).
  - **Dialog «В банке»**: 5 Wechsel, Partner und Nutzer.
  - 1 eigenes Material («Конспект „Числа и деньги“»), dazu je ein Beispiel chinesischer und russischer Text für den Ablauf „Hinzufügen“.
  - Vorbereitete Tagebuch-Einträge und Kartendaten, die zueinander passen (dieselben schwierigen Stellen überall).
- Chinesische Inhalte sollen sprachlich korrekt sein. Der Kunde lernt selbst Chinesisch und wird Fehler bemerken.
- App-Name bleibt Platzhalter „golos“, leicht austauschbar.

## 8. Technischer Rahmen

### 8.1 Ansatz  **[Entscheidung Designer]**
Erwogen wurden drei Wege:

| Weg | Bewertung |
|---|---|
| **Neuer Branch `trener` im selben Repository**, Designsystem und Bausteine übernehmen, Altes löschen | **gewählt**: nutzt alles Wiederverwendbare, eine Adresse unter /golos/v2/ |
| Eigenes neues Repository | doppelt alles, ergibt eine andere Adresse (golos-v2 statt golos/v2) |
| Beide Prototypen in einem Code mit Umschalter | doppelte Arbeit ohne Nutzen, die alte Version ist nur noch Referenz |

Der Branch `prototyp` bleibt als Archiv unverändert. `trener` zweigt von dessen letztem Stand ab.

### 8.2 Übernehmen, umbauen, löschen
- **Übernehmen:** Tokens (hell, dunkel, `night`) und Kontrastprüfung, `global.css`, russische Formatierung (Plural, Datum), UI-Bausteine (`Button`, `Chip`, `Sheet`, `ActionSheet`, `Banner`, `NavBar`, `TabBar`, `SegmentedControl`, `Toggle`, `TextField`, `EmptyState`, `PlayButton`, `ProgressLine`, `PrototypeHint`, Icons), `PhoneFrame`, `PrototypePanel`, Persistenz-Helfer, Test-Setup, Styleguide-Seite.
- **Umbauen:** `navigation.ts` (neue Tabs und Screens), `scenarios.ts` (neue Szenarien), `Recorder`/`LevelMeter` (echtes Mikrofon), `NightPlayer` (wird zur passiven Wiederholung), Onboarding, Profil, `content/ru.ts`.
- **Löschen:** Bibliothek, Ordner, Suche, Bearbeiten, Cover, „Text vertonen“, Vollbild- und Mini-Player samt Kapiteln, Tempo, Sleep-Timer und Mitlesen, Bibliotheks- und Generierungs-Store, Beispielbibliothek.
- **Neu:** Sitzung, Tonkurve, Bewertungs-Chip und Drei-Stufen-Zeichen, Kurs, Szenarien, Dialog, Material hinzufügen, Fortschritt mit drei Kartenvarianten, Analyse einer Stelle, Tagebuch, Variantenschalter, Label «клон».

### 8.3 Ton  **[Entscheidung Designer]**
- **Vorbild («клон» / «образец» / «собеседник»):** die eingebaute Sprachausgabe des Browsers (Web Speech API, `zh-CN`). Auf iOS gibt es eine chinesische Systemstimme. Die Ausgabe startet nur nach einer Nutzeraktion. Ist keine chinesische Stimme verfügbar, läuft die Wiedergabe stumm mit simulierter Dauer, dazu ein dezenter Hinweis. **[Annahme Claude]**
- **Eigene Aufnahme:** echt über das Mikrofon (MediaRecorder), **nur im Speicher gehalten** (bis zum Neuladen), nichts wird hochgeladen oder gespeichert. Die Pegelanzeige zeigt den **echten** Pegel.
- **Analyse:** vorbereitet. Je Phrase ist festgelegt, wie Versuch 1 und Versuch 2 ausfallen (zum Beispiel erst «Доработать» bei «háng», dann «Отлично»). **Ausnahme:** Ist die Aufnahme still oder zu leise (echter Pegel unter einer Schwelle), lautet das Ergebnis «не распознано». Das Prototyp-Menü kann Ergebnisse erzwingen. Die Tonkurve des Versuchs ist vorbereitet, nicht gemessen.

### 8.4 Persistenz
- Wie im Vorgänger in `localStorage` mit try/catch, aber mit **eigenem Schlüssel-Präfix** (zum Beispiel `golos-v2:`). Beide Prototypen laufen unter derselben Domain dsgngee.github.io und dürfen sich nicht gegenseitig überschreiben. **[Annahme Claude]**
- Gespeichert werden: Onboarding-Stand, Klon-Zustand, Sitzungsfortschritt, Wiederholungsplan, Einstellungen, gewählte Kartenvariante. Audio wird nicht gespeichert (8.3).

### 8.5 Veröffentlichung  **[Vorschlag Claude, bestätigt]**
- **Hauptadresse:** https://dsgngee.github.io/golos/v2/ (HTTPS, das Mikrofon funktioniert auch auf dem iPhone).
- Der **alte Prototyp bleibt unverändert** unter https://dsgngee.github.io/golos/. Das Deploy-Skript wird so umgestellt, dass es **nur den Ordner `v2/`** im Branch `gh-pages` schreibt und den Rest unangetastet lässt (`gh-pages` mit `dest: 'v2'` und `add: true`).
- `base: './'` und Hash-Routing bleiben, deshalb läuft der Build im Unterordner ohne Anpassung.
- Ein Artifact ist optional. Dort ist eventuell das Mikrofon gesperrt.

### 8.6 Übriges
Wie im Vorgänger: React, Vite, TypeScript, Zustand, CSS Modules mit Token-Variablen, kein UI-Kit, iPhone-Rahmen auf dem Desktop, randlos auf dem Telefon, iOS-Gefühl (Active-States, keine Textauswahl auf Bedienelementen, keine eigene Wischgeste vom Rand).

## 9. Was dem Umsetzer überlassen ist
- Genaue Animationen der Bühnenwechsel (ruhig, kurz, mit reduced-motion-Variante).
- Wie die Tonkurve gezeichnet wird (SVG empfohlen) und welche Kurvenformen vorbereitet werden.
- Stimme und Tonhöhe für «собеседник» im Unterschied zu «клон».
- Fachliche Auswahl der Laute im Raster, solange sie für Russischsprachige typisch schwierig sind.
- Schrift für Pinyin, falls Onest nicht reicht (4.1).
- Aufteilung in Komponenten und Stores.

## 10. Erfolgskriterien
1. Der Kunde öffnet https://dsgngee.github.io/golos/v2/ auf dem iPhone in Safari, erlaubt das Mikrofon und klickt **alle Abläufe aus 6.1–6.10** ohne Sackgasse durch. Mit dem Prototyp-Menü lässt sich jeder Zustand erreichen.
2. In einer Sitzung **hört** man das Vorbild, nimmt sich **wirklich** auf, hört sich mit «Я» wieder an und sieht die Analyse. Eine stille Aufnahme ergibt «не распознано».
3. Die Prinzipien aus 2.1 sind eingehalten: Kein Screen zeigt Pinyin oder Übersetzung vor dem ersten eigenen Versuch, auf jedem Screen mit «Клон» ist das Mikrofon sichtbar, nirgends gibt es Serien, Punkte oder Strafen.
4. Alle drei Kartenvarianten lassen sich per Schalter und per Prototyp-Menü wechseln, und die Wahl bleibt nach dem Neuladen erhalten.
5. Der alte Prototyp unter /golos/ funktioniert nach dem Deploy unverändert.
6. Alle Texte sind russisch, die chinesischen Inhalte korrekt, und **kein Überlauf** tritt bei 375 pt auf, auch nicht bei Pinyin mit Tonzeichen.
7. Jeder Screen nutzt nur Tokens. Die Styleguide-Seite zeigt die neuen Bausteine (Tonkurve, Bewertungs-Chip, Drei-Stufen-Zeichen, «клон»-Label, Variantenschalter, Pinyin-Musterblock).
8. Kontrastregeln aus dem Vorgänger sind erfüllt, und keine Information wird nur über Farbe vermittelt.
