import { useEffect, useRef, useState } from 'react';
import { playClip } from '../../audio/playClip';
import { t } from '../../content/ru';
import type { Spot } from '../../data/types';
import { useClips, type Clip } from '../../store/clips';
import styles from './progress.module.css';

const SAMPLE_MS = 1500;

/** Erste und letzte echte Aufnahme zu den Phrasen einer Stelle; ohne Aufnahmen gibt es nur ein Beispiel. */
export function beforeAfter(spot: Spot, clips: Clip[] = useClips.getState().clips): { before?: Clip; after?: Clip; sample: boolean } {
  const own = clips.filter((c) => spot.phraseIds.includes(c.phraseId)).sort((a, b) => a.at - b.at);
  if (own.length === 0) return { sample: true };
  return { before: own[0], after: own[own.length - 1], sample: false };
}

export interface ClipPill {
  key: string;
  text: string;
  label: string;
  clip?: Clip;
}

/** Pillen mit echter Wiedergabe; ohne Clip (oder bei `sample`) 1,5 s simuliert. */
export function ClipPills({ pills, sample }: { pills: ClipPill[]; sample: boolean }) {
  const [playing, setPlaying] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      clearTimeout(timer.current);
    };
  }, []);

  const play = (pill: ClipPill) => {
    if (playing) return;
    setPlaying(pill.key);
    if (sample || !pill.clip) {
      timer.current = setTimeout(() => setPlaying(null), SAMPLE_MS);
      return;
    }
    // Schlägt die Wiedergabe fehl, darf die Pille nicht in «spielt» hängen bleiben.
    playClip(pill.clip.url)
      .catch(() => undefined)
      .finally(() => alive.current && setPlaying(null));
  };

  return (
    <div className={styles.pills}>
      {pills.map((p) => (
        <button key={p.key} type="button" className={styles.pill} aria-label={p.label} aria-pressed={playing === p.key} onClick={() => play(p)}>
          {p.text}
        </button>
      ))}
      {sample && <span className={styles.sampleTag}>{t.progress.sample}</span>}
    </div>
  );
}

/** Vorher/Nachher-Pillen einer Stelle. */
export function BeforeAfterPills({ spot }: { spot: Spot }) {
  const clips = useClips((s) => s.clips);
  const { before, after, sample } = beforeAfter(spot, clips);
  return (
    <ClipPills
      sample={sample}
      pills={[
        { key: 'before', text: t.progress.before, label: t.progress.playBefore(spot.label), clip: before },
        { key: 'after', text: t.progress.after, label: t.progress.playAfter(spot.label), clip: after },
      ]}
    />
  );
}
