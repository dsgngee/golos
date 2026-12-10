import { useState } from 'react';
import { t } from '../../content/ru';
import { soundGrid, spots, toneLevels } from '../../data/progress';
import type { Level, Spot, Tone } from '../../data/types';
import { countLabel, FORMS } from '../../i18n/format';
import { useFlow } from '../../store/flow';
import { LevelMark } from '../../ui/LevelMark';
import { BeforeAfterPills } from './BeforeAfter';
import { ToneGlyph } from './ToneGlyph';
import styles from './progress.module.css';

export { beforeAfter } from './BeforeAfter';

const TONES = [1, 2, 3, 4] as const;
const LEVELS: Level[] = ['ok', 'mid', 'hard'];

/** Anzahl der Kacheln im Raster: Töne plus Laute. */
const gridCount = TONES.length + soundGrid.length;
const confidentCount = TONES.filter((n) => toneLevels[n] === 'ok').length + soundGrid.filter((s) => s.level === 'ok').length;
const rank: Record<Level, number> = { hard: 0, mid: 1, ok: 2 };
/** Stellen, die noch Arbeit brauchen: hard vor mid, bei Gleichstand mehr Versuche zuerst. */
const hardSpots = spots.filter((s) => s.level !== 'ok').sort((a, b) => rank[a.level] - rank[b.level] || b.attempts - a.attempts);

const useOpenSpot = () => {
  const open = useFlow((s) => s.open);
  return (id: string) => open({ kind: 'spot', id });
};

/** Kachel eines Tons oder Lauts; antippbar nur, wenn es dazu eine Stelle gibt. */
function Tile({ level, spotId, label, name, glyph, testId }: { level: Level; spotId?: string; label: string; name: string; glyph?: Tone; testId?: string }) {
  const openSpot = useOpenSpot();
  const cls = `${styles.tile} ${level === 'hard' ? styles.tileHard : ''}`;
  const body = (
    <>
      {glyph ? <ToneGlyph tone={glyph} /> : null}
      <span className={styles.tileLabel}>{label}</span>
      <LevelMark level={level} />
    </>
  );
  return spotId ? (
    <button type="button" className={cls} aria-label={name} data-testid={testId} onClick={() => openSpot(spotId)}>
      {body}
    </button>
  ) : (
    <div className={cls} role="group" aria-label={name} data-testid={testId}>
      {body}
    </div>
  );
}

const toneSpot = (n: number) => spots.find((s) => s.kind === 'tone' && s.tone === n)?.id;
const soundSpot = (sound: string) => spots.find((s) => s.sound === sound)?.id;

function ToneTiles() {
  return (
    <div className={styles.toneRow}>
      {TONES.map((n) => (
        <Tile key={n} level={toneLevels[n]} spotId={toneSpot(n)} label={t.progress.tone(n)} name={t.progress.toneTile(n, t.level[toneLevels[n]])} glyph={n} />
      ))}
    </div>
  );
}

function SoundTiles() {
  return (
    <div className={styles.soundGrid}>
      {soundGrid.map((s) => (
        <Tile key={s.sound} level={s.level} spotId={soundSpot(s.sound)} label={s.sound} name={t.progress.soundTile(s.sound, t.level[s.level])} testId="sound-tile" />
      ))}
    </div>
  );
}

function Legend() {
  return (
    <div className={styles.legend}>
      <span className={styles.caption}>{t.progress.legend}</span>
      {LEVELS.map((l) => (
        <LevelMark key={l} level={l} withLabel />
      ))}
    </div>
  );
}

/** Variante A: Töne und Laute als Raster mit Legende. */
function Grid({ withTones = true }: { withTones?: boolean }) {
  return (
    <div className={styles.block}>
      {withTones && (
        <>
          <h2 className={styles.caption}>{t.progress.tones}</h2>
          <ToneTiles />
        </>
      )}
      <h2 className={styles.caption}>{t.progress.sounds}</h2>
      <SoundTiles />
      <Legend />
    </div>
  );
}

/** Beispiel mit hervorgehobener Silbe: fett und unterstrichen, nicht nur farbig. */
function Example({ spot }: { spot: Spot }) {
  return (
    <span className={styles.example} lang="zh-Latn">
      {spot.example.syllables.map((s, i) => (
        <span key={i} className={i === spot.highlight ? styles.hl : undefined}>
          {s.py}
        </span>
      ))}
    </span>
  );
}

function SpotRow({ spot }: { spot: Spot }) {
  const openSpot = useOpenSpot();
  return (
    <li className={styles.spotRow} data-testid="spot-row" data-spot={spot.id}>
      <button type="button" className={styles.spotMain} onClick={() => openSpot(spot.id)}>
        <span className={styles.spotHead}>
          <span className={styles.spotLabel}>{spot.label}</span>
          <LevelMark level={spot.level} />
        </span>
        <Example spot={spot} />
        <span className={styles.meta}>{countLabel(spot.attempts, FORMS.attempt)}</span>
      </button>
      <BeforeAfterPills spot={spot} />
    </li>
  );
}

/** Variante B: Liste der schwierigen Stellen, danach eine Zeile mit der Zahl der sicheren Stellen. */
function List() {
  return (
    <div className={styles.block}>
      <h2 className={styles.caption}>{t.progress.hardSpots(hardSpots.length)}</h2>
      <ul className={styles.spotList}>
        {hardSpots.map((s) => (
          <SpotRow key={s.id} spot={s} />
        ))}
      </ul>
      <p className={styles.confident}>{t.progress.confident(confidentCount)}</p>
    </div>
  );
}

/** Variante C: Tonkacheln, die drei schwierigsten Stellen, darunter das aufklappbare Raster. */
function Combo() {
  const [all, setAll] = useState(false);
  return (
    <div className={styles.block}>
      <ToneTiles />
      <h2 className={styles.caption}>{t.progress.hardest}</h2>
      <ul className={styles.spotList}>
        {hardSpots.slice(0, 3).map((s) => (
          <SpotRow key={s.id} spot={s} />
        ))}
      </ul>
      <button type="button" className={styles.allRow} aria-expanded={all} onClick={() => setAll((v) => !v)}>
        {t.progress.allSounds(gridCount)}
      </button>
      {all && <Grid withTones={false} />}
    </div>
  );
}

export function PronunciationMap({ variant }: { variant: 'A' | 'B' | 'C' }) {
  return variant === 'A' ? <Grid /> : variant === 'B' ? <List /> : <Combo />;
}
