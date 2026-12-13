import { useState, type ReactNode } from 'react';
import { t } from '../../content/ru';
import { contrastRatio } from '../../design/contrast';
import { colorTokenNames, colors, contrastRules, radius, typeScale, type ThemeName, type TypeStyleName } from '../../design/tokens';
import { Button } from '../../ui/Button';
import { Chip } from '../../ui/Chip';
import { EmptyState } from '../../ui/EmptyState';
import { NavBar } from '../../ui/NavBar';
import { PlayButton } from '../../ui/PlayButton';
import { ProgressLine } from '../../ui/ProgressLine';
import { PrototypeHint } from '../../ui/PrototypeHint';
import { SegmentedControl } from '../../ui/SegmentedControl';
import { TabBar } from '../../ui/TabBar';
import { TextField } from '../../ui/TextField';
import { Toggle } from '../../ui/Toggle';
import { ActionSheet } from '../../ui/ActionSheet';
import { BannerView } from '../../ui/Banner';
import { ICON_NAMES, Icon } from '../../ui/icons';
import { LevelMeter } from '../../ui/LevelMeter';
import { Sheet } from '../../ui/Sheet';
import { Bubble } from '../../ui/Bubble';
import { CloneTag } from '../../ui/CloneTag';
import { GradeChip } from '../../ui/GradeChip';
import { GradeResult } from '../../ui/GradeResult';
import { LevelMark } from '../../ui/LevelMark';
import { MicButton } from '../../ui/MicButton';
import { PhraseText } from '../../ui/PhraseText';
import { SyllableStrip } from '../../ui/SyllableStrip';
import { ProgressRing } from '../../ui/ProgressRing';
import { StepBar } from '../../ui/StepBar';
import { ToneCurve } from '../../ui/ToneCurve';
import { VariantSwitch } from '../../ui/VariantSwitch';
import { BANK_PHRASE_ID, phrases } from '../../data/phrases';
import { BottomBar } from '../session/BottomBar';
import type { Tone } from '../../data/types';

import styles from './Styleguide.module.css';

// Beschriftungen auf Deutsch (für Designer und Entwickler), Beispielinhalte russisch.

const themeNames: Record<ThemeName, string> = { light: 'Hell', dark: 'Dunkel', night: 'Nacht (Gute-Nacht-Player)' };
const bank = phrases.find((p) => p.id === BANK_PHRASE_ID)!;
const bankUser: Tone[] = bank.syllables.map((y, i) => (i === 6 ? 4 : (y.spoken ?? y.tone)));
const ALL_REVEALED = { hanzi: true, pinyin: true, ru: true };

// Alle Pinyin-Silben mit Tonzeichen aus Spec 4.1 (Musterblock für den Schrifttest).
const PINYIN_SAMPLE = ['ā á ǎ à', 'ē é ě è', 'ī í ǐ ì', 'ō ó ǒ ò', 'ū ú ǔ ù', 'ǖ ǘ ǚ ǜ ü'];

const THEMES: ThemeName[] = ['light', 'dark', 'night'];
const comma = (n: number) => n.toFixed(2).replace('.', ',');

const typeSamples: Record<TypeStyleName, string> = {
  titleXL: t.styleguide.titleXL,
  title: t.styleguide.title,
  body: t.styleguide.body,
  meta: t.styleguide.meta,
  mono: t.styleguide.mono,
  label: t.styleguide.label,
};

function Item({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={styles.item}>
      <p className={styles.itemLabel}>{label}</p>
      <div className={styles.itemBody}>{children}</div>
    </div>
  );
}

function Board({ theme }: { theme: 'light' | 'dark' }) {
  const [seg, setSeg] = useState('a');
  const [on, setOn] = useState(true);
  const [field, setField] = useState<string>(t.styleguide.fieldValue);
  const [rate, setRate] = useState<number>(1);
  return (
    <div data-testid="component-board" data-theme={theme} className={styles.board}>
      <h3 className={styles.h3}>{themeNames[theme]}</h3>
      <Item label="Button: filled · outline · plain · destructive · disabled">
        <div className={styles.stack}>
          <Button>{t.styleguide.filled}</Button>
          <Button variant="outline" trailing="+">
            {t.styleguide.outline}
          </Button>
          <Button variant="plain" full={false}>
            {t.styleguide.plain}
          </Button>
          <Button variant="destructive">{t.styleguide.destructive}</Button>
          <Button disabled>{t.styleguide.disabled}</Button>
        </div>
      </Item>
      <Item label="PlayButton (l/m, aus/an)">
        <div className={styles.row}>
          <PlayButton playing={false} onToggle={() => {}} />
          <PlayButton playing onToggle={() => {}} />
          <PlayButton size="m" playing={false} onToggle={() => {}} />
        </div>
      </Item>
      <Item label="ProgressLine (auf Hintergrund)">
        <div className={styles.narrow}>
          <ProgressLine valueSec={761} max={1100} onSeek={() => {}} />
        </div>
      </Item>
      <Item label="Chip · SegmentedControl · Toggle">
        <div className={styles.stack}>
          <div className={styles.row}>
            <Chip selected onClick={() => {}}>
              {t.styleguide.chipA}
            </Chip>
            <Chip onClick={() => {}}>{t.styleguide.chipB}</Chip>
          </div>
          <SegmentedControl<string>
            ariaLabel="Demo"
            value={seg}
            onChange={setSeg}
            options={[
              { value: 'a', label: t.styleguide.segA },
              { value: 'b', label: t.styleguide.segB },
            ]}
          />
          <Toggle checked={on} onChange={setOn} label={t.styleguide.toggle} />
        </div>
      </Item>
      <Item label="TextField · PrototypeHint">
        <div className={styles.stack}>
          <TextField label={t.styleguide.field} value={field} onChange={setField} />
          <PrototypeHint onClick={() => {}}>{t.styleguide.hint}</PrototypeHint>
        </div>
      </Item>
      <Item label="NavBar">
        <div className={styles.narrow}>
          <NavBar title={t.styleguide.nav} onBack={() => {}} right={<Button variant="plain" full={false}>{t.common.done}</Button>} />
        </div>
      </Item>
      <Item label="EmptyState">
        <div className={styles.narrow}>
          <EmptyState title={t.styleguide.emptyTitle} body={t.styleguide.emptyBody} action={{ label: t.styleguide.emptyAction, onClick: () => {} }} />
        </div>
      </Item>
      <Item label="Sheet (inline)">
        <div className={styles.narrow}>
          <Sheet open inline onClose={() => {}} title={t.styleguide.speed}>
            <SegmentedControl<number>
              ariaLabel={t.styleguide.speed}
              value={rate}
              onChange={setRate}
              options={[1, 1.5, 2].map((r) => ({ value: r, label: String(r) }))}
            />
          </Sheet>
        </div>
      </Item>
      <Item label="ActionSheet (inline)">
        <div className={styles.narrow}>
          <ActionSheet
            open
            inline
            onClose={() => {}}
            title={t.styleguide.title}
            actions={[
              { label: t.styleguide.sheetItem, onSelect: () => {} },
              { label: t.styleguide.destructive, destructive: true, onSelect: () => {} },
            ]}
          />
        </div>
      </Item>
      <Item label="Banner">
        <BannerView inline title={t.styleguide.bannerTitle} body={t.styleguide.bannerBody} onPress={() => {}} />
      </Item>
      <Item label="LevelMeter: aus · an">
        <div className={styles.row}>
          <LevelMeter level={null} />
          <LevelMeter level={0.6} />
        </div>
      </Item>
      <Item label="Icons">
        <div className={styles.icons}>
          {ICON_NAMES.map((n) => (
            <span key={n} className={styles.iconCell}>
              <Icon name={n} />
              <code className={styles.hex}>{n}</code>
            </span>
          ))}
        </div>
      </Item>
      <Item label="Sprechtrainer: ToneCurve (normal · kompakt · ohne Hervorhebung)">
        <div className={styles.stack}>
          <ToneCurve syllables={bank.syllables} userTones={bankUser} highlight={6} />
          <ToneCurve syllables={bank.syllables} userTones={bankUser} highlight={6} compact />
          <ToneCurve syllables={bank.syllables.slice(0, 4)} />
        </div>
      </Item>
      <Item label="GradeChip: gut · üben · nicht erkannt">
        <div className={styles.row}>
          <GradeChip grade="good" />
          <GradeChip grade="work" />
          <GradeChip grade="unrecognized" />
        </div>
      </Item>
      <Item label="GradeResult (Sitzung): gut · üben · nicht erkannt">
        <div className={styles.row}>
          <GradeResult grade="good" />
          <GradeResult grade="work" />
          <GradeResult grade="unrecognized" />
        </div>
      </Item>
      <Item label="SyllableStrip: groß (Analyse) · kompakt mit Tonkurve als Marker">
        <div className={styles.stack}>
          <SyllableStrip phrase={bank} variant="full" userTones={bankUser} highlight={6} />
          <SyllableStrip phrase={bank} variant="compact" highlight={6} />
        </div>
      </Item>
      <Item label="LevelMark: ok · mid · hard (mit und ohne Text)">
        <div className={styles.row}>
          <LevelMark level="ok" withLabel />
          <LevelMark level="mid" withLabel />
          <LevelMark level="hard" withLabel />
          <LevelMark level="ok" />
          <LevelMark level="mid" />
          <LevelMark level="hard" />
        </div>
      </Item>
      <Item label="CloneTag: Klon · Muster · Partner">
        <div className={styles.row}>
          <CloneTag kind="clone" />
          <CloneTag kind="sample" />
          <CloneTag kind="partner" />
        </div>
      </Item>
      <Item label="StepBar (Schritt 1, 4, 7) · ProgressRing (auf Hintergrund, invertiert)">
        <div className={styles.stack}>
          <StepBar index={0} />
          <StepBar index={3} />
          <StepBar index={6} />
          <div className={styles.row}>
            <ProgressRing done={3} total={5} tone="onBg" />
            <span className={styles.inverseBox}>
              <ProgressRing done={3} total={5} tone="onInverse" />
            </span>
          </div>
        </div>
      </Item>
      <Item label="PhraseText: Bühne offen · verdeckt · Blase · Zeile">
        <div className={styles.stack}>
          <PhraseText phrase={bank} reveal={ALL_REVEALED} highlight={6} size="stage" />
          <PhraseText phrase={bank} reveal={{ hanzi: true, pinyin: false, ru: false }} size="stage" />
          <PhraseText phrase={bank} reveal={ALL_REVEALED} size="bubble" />
          <PhraseText phrase={bank} reveal={ALL_REVEALED} size="row" />
        </div>
      </Item>
      <Item label="MicButton: bereit · Aufnahme (Pegel 0,2) · Verarbeitung · gesperrt">
        <div className={styles.row}>
          <MicButton state="idle" onPress={() => {}} level={null} />
          <MicButton state="recording" onPress={() => {}} level={0.2} />
          <MicButton state="processing" onPress={() => {}} level={null} />
          <MicButton state="disabled" onPress={() => {}} level={null} />
        </div>
      </Item>
      <Item label="Bubble: Partner · Klon · Nutzer">
        <div className={styles.stack}>
          <Bubble who="partner">
            <CloneTag kind="partner" />
            <PhraseText phrase={bank} reveal={ALL_REVEALED} size="bubble" />
          </Bubble>
          <Bubble who="clone">
            <CloneTag kind="clone" />
            <PhraseText phrase={bank} reveal={ALL_REVEALED} highlight={6} size="bubble" />
          </Bubble>
          <Bubble who="user">
            <PhraseText phrase={bank} reveal={{ hanzi: true, pinyin: false, ru: false }} size="bubble" />
          </Bubble>
        </div>
      </Item>
      <Item label="BottomBar (Sitzung, Dialog): Klon · Hinweis in der Wiederholung · Muster ohne Klon">
        <div className={styles.stack}>
          <BottomBar voice="clone" onClone={() => {}} mic="idle" onMic={() => {}} level={null} onMe={() => {}} meEnabled cloneHint={false} />
          <BottomBar voice="clone" onClone={() => {}} mic="recording" onMic={() => {}} level={0.2} onMe={() => {}} meEnabled={false} cloneHint />
          <BottomBar voice="sample" onClone={() => {}} mic="disabled" onMic={() => {}} level={null} onMe={() => {}} meEnabled={false} cloneHint={false} />
        </div>
      </Item>
      <Item label="Prototyp-Elemente: VariantSwitch · PrototypeHint">
        <div className={styles.row}>
          <VariantSwitch variantKey="progressMap" />
          <PrototypeHint onClick={() => {}}>{t.styleguide.hint}</PrototypeHint>
        </div>
      </Item>
      <Item label="TabBar (Dock)">
        <div className={styles.dockBox}>
          <TabBar />
        </div>
      </Item>
    </div>
  );
}

export function Styleguide() {
  return (
    <div className={styles.page} data-theme="light">
      <header className={styles.header}>
        <h1 className={styles.h1}>Styleguide golos</h1>
        <p className={styles.lead}>
          Richtung B „Studio“ (Hi-Fi hell). Quelle aller Werte: src/design/tokens.ts. Diese Seite ist die Übergabe an die
          spätere App-Implementierung.
        </p>
      </header>

      <section className={styles.section}>
        <h2 className={styles.h2}>Farben</h2>
        {THEMES.map((th) => (
          <div key={th} className={styles.themeBlock}>
            <h3 className={styles.h3}>{themeNames[th]}</h3>
            <div className={styles.swatches}>
              {colorTokenNames.map((name) => (
                <div key={name} data-testid="swatch" className={styles.swatch}>
                  <span className={styles.chipColor} style={{ background: colors[th][name] }} />
                  <code className={styles.code}>{name}</code>
                  <code className={styles.hex}>{colors[th][name]}</code>
                </div>
              ))}
            </div>
          </div>
        ))}
      </section>

      <section className={styles.section}>
        <h2 className={styles.h2}>Kontrast</h2>
        <div className={styles.tableScroll}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Theme</th>
              <th>Vordergrund / Hintergrund</th>
              <th>Verhältnis</th>
              <th>Minimum</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {THEMES.flatMap((th) =>
              contrastRules.map((r) => {
                const ratio = contrastRatio(colors[th][r.fg], colors[th][r.bg]);
                return (
                  <tr key={`${th}-${r.fg}-${r.bg}`} data-testid="contrast-row">
                    <td>{themeNames[th]}</td>
                    <td>
                      <span className={styles.pair} data-decor aria-hidden="true" style={{ background: colors[th][r.bg], color: colors[th][r.fg] }}>
                        Aa
                      </span>{' '}
                      {r.fg} / {r.bg}
                    </td>
                    <td>{comma(ratio)} : 1</td>
                    <td>{String(r.min).replace('.', ',')} : 1</td>
                    <td>{ratio >= r.min ? '✓' : '✗'}</td>
                  </tr>
                );
              }),
            )}
          </tbody>
        </table>
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.h2}>Typografie</h2>
        {(Object.keys(typeScale) as TypeStyleName[]).map((name) => {
          const s = typeScale[name];
          return (
            <div key={name} className={styles.typeRow}>
              <code className={styles.code}>
                {name} · {s.family === 'sans' ? 'Onest' : 'JetBrains Mono'} {s.sizePx}/{s.weight} · {s.letterSpacingEm} em
              </code>
              <p
                style={{
                  fontFamily: `var(--font-${s.family})`,
                  fontSize: s.sizePx,
                  fontWeight: s.weight,
                  lineHeight: s.lineHeight,
                  letterSpacing: `${s.letterSpacingEm}em`,
                  textTransform: name === 'label' ? 'uppercase' : undefined,
                }}
              >
                {typeSamples[name]}
              </p>
            </div>
          );
        })}
      </section>

      <section className={styles.section}>
        <h2 className={styles.h2}>Formen</h2>
        <div className={styles.row}>
          {Object.entries(radius).map(([k, v]) => (
            <div key={k} className={styles.radius} style={{ borderRadius: Math.min(v, 40) }}>
              <code className={styles.code}>
                {k} · {v === 999 ? 'rund' : `${v} px`}
              </code>
            </div>
          ))}
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.h2}>Pinyin-Musterblock</h2>
        <p className={styles.lead}>
          Schrifttest nach Spec 4.1: Onest, groß, alle Tonzeichen. Prüfung im Browser (Chromium, 2026-12-10): Onest zeigt alle
          Zeichen und die Tonzeichen sitzen sauber, Pinyin bleibt deshalb in Onest. Keine Ausweichschrift nötig.
        </p>
        <div data-testid="pinyin-sample" className={styles.pinyinSample} lang="zh-Latn-pinyin">
          {PINYIN_SAMPLE.map((line) => (
            <p key={line}>{line}</p>
          ))}
          <p>{bank.syllables.map((y) => y.py).join(' ')}</p>
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.h2}>Komponenten</h2>
        <div className={styles.boards}>
          <Board theme="light" />
          <Board theme="dark" />
        </div>
      </section>
    </div>
  );
}
