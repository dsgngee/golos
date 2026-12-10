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

import styles from './Styleguide.module.css';

// Beschriftungen auf Deutsch (für Designer und Entwickler), Beispielinhalte russisch.

const themeNames: Record<ThemeName, string> = { light: 'Hell', dark: 'Dunkel', night: 'Nacht (Gute-Nacht-Player)' };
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
        <h2 className={styles.h2}>Komponenten</h2>
        <div className={styles.boards}>
          <Board theme="light" />
          <Board theme="dark" />
        </div>
      </section>
    </div>
  );
}
