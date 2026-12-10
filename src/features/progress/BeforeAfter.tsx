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

type Which = 'before' | 'after';

/** Vorher/Nachher-Pillen: spielen echte Aufnahmen, sonst 1,5 s simuliert mit dem Hinweis «Beispiel». */
export function BeforeAfterPills({ spot }: { spot: Spot }) {
  const clips = useClips((s) => s.clips);
  const { before, after, sample } = beforeAfter(spot, clips);
  const [playing, setPlaying] = useState<Which | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      clearTimeout(timer.current);
    };
  }, []);

  const play = (which: Which) => {
    if (playing) return;
    setPlaying(which);
    const clip = which === 'before' ? before : after;
    if (sample || !clip) {
      timer.current = setTimeout(() => setPlaying(null), SAMPLE_MS);
      return;
    }
    void playClip(clip.url).then(() => alive.current && setPlaying(null));
  };

  const pill = (which: Which, text: string, label: string) => (
    <button type="button" className={styles.pill} aria-label={label} aria-pressed={playing === which} onClick={() => play(which)}>
      {text}
    </button>
  );

  return (
    <div className={styles.pills}>
      {pill('before', t.progress.before, t.progress.playBefore(spot.label))}
      {pill('after', t.progress.after, t.progress.playAfter(spot.label))}
      {sample && <span className={styles.sampleTag}>{t.progress.sample}</span>}
    </div>
  );
}
