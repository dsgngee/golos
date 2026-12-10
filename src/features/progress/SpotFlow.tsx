import { useEffect, useState } from 'react';
import { playClip } from '../../audio/playClip';
import { cancelSpeech, speak } from '../../audio/speech';
import { t } from '../../content/ru';
import { phraseById } from '../../data/phrases';
import { spots } from '../../data/progress';
import { formatDay } from '../../i18n/format';
import { useClips } from '../../store/clips';
import { todayDate } from '../../store/clock';
import { useFlow } from '../../store/flow';
import { useSettings } from '../../store/settings';
import { useVoice, voiceLabel } from '../../store/voice';
import { Button } from '../../ui/Button';
import { CloneTag } from '../../ui/CloneTag';
import { EmptyState } from '../../ui/EmptyState';
import { Icon } from '../../ui/icons';
import { PlayButton } from '../../ui/PlayButton';
import { ToneCurve } from '../../ui/ToneCurve';
import styles from './spot.module.css';

/** Tag der Aufnahme (heute, gestern oder Datum, groß geschrieben); `day` ist ein ISO-Tag der Prototyp-Uhr, lokal gelesen. */
function dayLabel(day: string): string {
  const [y, m, d] = day.split('-').map(Number);
  const text = formatDay(new Date(y, m - 1, d), todayDate());
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Analyse einer Stelle: Erklärung, Tonkurve, Minimalpaar, eigene Aufnahmen und der Weg ins Training. */
export function SpotFlow({ id }: { id: string }) {
  const close = useFlow((s) => s.close);
  const open = useFlow((s) => s.open);
  const clone = useVoice((s) => s.clone);
  const clips = useClips((s) => s.clips);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const spot = spots.find((s) => s.id === id);

  useEffect(() => () => cancelSpeech(), []);

  const head = (
    <header className={styles.head}>
      <button type="button" className={styles.close} aria-label={t.flow.close} onClick={close}>
        <Icon name="close" size={24} />
      </button>
    </header>
  );

  if (!spot) {
    return (
      <>
        {head}
        <div className={styles.emptyWrap}>
          <EmptyState title={t.spot.notFoundTitle} body={t.spot.notFoundBody} action={{ label: t.common.close, onClick: close }} />
        </div>
      </>
    );
  }

  const voice = voiceLabel(clone);
  const own = clips.filter((c) => spot.phraseIds.includes(c.phraseId)).sort((a, b) => b.at - a.at);
  const play = (clipId: string, url: string) => {
    setPlayingId(clipId);
    void playClip(url).then(() => setPlayingId((cur) => (cur === clipId ? null : cur)));
  };

  return (
    <>
      {head}
      <div className={styles.scroll}>
        <h2 className={styles.title}>{spot.label}</h2>
        <p className={styles.explanation}>{spot.explanation}</p>
        <ToneCurve syllables={spot.example.syllables} highlight={spot.highlight} />

        <section className={styles.section}>
          <span className={styles.caption}>{t.spot.pair}</span>
          <div className={styles.pairRow}>
            {spot.pair.map((p, i) => {
              // Die TTS bekommt Hanzi im passenden Ton, nie Pinyin. Ohne Hanzi bleibt die Seite reiner Text.
              const h = spot.pairHanzi?.[i];
              return h ? (
                <button key={p} type="button" className={styles.pairPill} onClick={() => void speak(h, { voice, rate: 'slow' })}>
                  <Icon name="play" size={14} />
                  {p}
                  <CloneTag kind={voice} />
                </button>
              ) : (
                <span key={p} className={styles.pairText}>
                  {p}
                </span>
              );
            })}
          </div>
        </section>

        <section className={styles.section}>
          <span className={styles.caption}>{t.spot.recordings}</span>
          {own.length === 0 ? (
            <p className={styles.note}>{t.spot.noRecordings}</p>
          ) : (
            <ul className={styles.clips}>
              {own.map((c) => (
                <li key={c.id} className={styles.clip} data-testid="own-clip">
                  <span className={styles.clipText}>
                    <span lang="zh" className={styles.clipHanzi}>
                      {phraseById(c.phraseId).hanzi}
                    </span>
                    <span className={styles.note}>{dayLabel(c.day)}</span>
                  </span>
                  <PlayButton size="m" tone="quiet" playing={playingId === c.id} onToggle={() => play(c.id, c.url)} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <div className={styles.bar}>
        <Button onClick={() => open({ kind: 'session', source: { type: 'spot', id: spot.id } })}>{t.spot.train}</Button>
      </div>
    </>
  );
}
