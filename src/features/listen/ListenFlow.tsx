import { useEffect, useMemo, useState } from 'react';
import { cancelSpeech, estimateMs, speak } from '../../audio/speech';
import { t } from '../../content/ru';
import { phraseById, phrases } from '../../data/phrases';
import { useFlow } from '../../store/flow';
import { today } from '../../store/clock';
import { useSettings } from '../../store/settings';
import { useStudy } from '../../store/study';
import { useVoice, voiceLabel } from '../../store/voice';
import { Button } from '../../ui/Button';
import { CloneTag } from '../../ui/CloneTag';
import { EmptyState } from '../../ui/EmptyState';
import { PlayButton } from '../../ui/PlayButton';
import { Icon } from '../../ui/icons';
import { dueIds } from '../session/schedule';
import styles from './ListenFlow.module.css';

/** Pause nach jeder Phrase, relativ zur geschätzten Sprechdauer: Zeit zum Nachsprechen. */
export const PAUSE_FACTOR = 1.5;
const MAX_PHRASES = 12;

/** Heute fällige Wiederholungen zuerst, dann die zuletzt gelernten Phrasen. */
function pickIds(review: ReturnType<typeof useStudy.getState>['review'], learned: string[]): string[] {
  const known = new Set(phrases.map((p) => p.id));
  const out: string[] = [];
  for (const id of [...dueIds(review, today()), ...[...learned].reverse()]) {
    if (known.has(id) && !out.includes(id)) out.push(id);
    if (out.length === MAX_PHRASES) break;
  }
  return out;
}

/** Passive Wiederholung ohne Bildschirm: Phrase hören, Pause zum Nachsprechen, nächste Phrase. Kein Mikrofon. */
export function ListenFlow() {
  const close = useFlow((s) => s.close);
  const clone = useVoice((s) => s.clone);
  const rate = useSettings((s) => s.sampleRate);
  // Die Liste wird einmal beim Öffnen festgelegt, damit der Fortschritt stabil bleibt.
  const [ids] = useState(() => pickIds(useStudy.getState().review, useStudy.getState().learned));
  const hanzi = useMemo(() => ids.map((id) => phraseById(id).hanzi), [ids]);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [pausing, setPausing] = useState(false);
  const [done, setDone] = useState(false);
  // Erhöht sich bei jedem Sprung, damit auch ein geklemmter Sprung die Phrase neu startet.
  const [run, setRun] = useState(0);
  const voice = voiceLabel(clone);

  useEffect(() => {
    if (!playing || done || hanzi.length === 0) return;
    // Jeder Lauf hat ein eigenes Token: ein spät aufgelöstes speak darf nach Pause, Sprung oder Abbau nichts mehr bewegen.
    let live = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const text = hanzi[index];
    setPausing(false);
    void speak(text, { voice, rate }).then(() => {
      if (!live) return;
      setPausing(true);
      timer = setTimeout(() => {
        if (!live) return;
        if (index + 1 >= hanzi.length) setDone(true);
        else setIndex(index + 1);
      }, PAUSE_FACTOR * estimateMs(text));
    });
    return () => {
      live = false;
      clearTimeout(timer);
      cancelSpeech();
    };
  }, [playing, done, index, run, hanzi, voice, rate]);

  const jump = (to: number) => {
    setIndex(Math.min(hanzi.length - 1, Math.max(0, to)));
    setPlaying(true);
    setDone(false);
    setRun((n) => n + 1);
  };

  if (hanzi.length === 0) {
    return (
      <div className={styles.night} data-theme="night">
        <button className={styles.close} aria-label={t.flow.close} onClick={close}>
          <Icon name="close" size={24} />
        </button>
        <EmptyState title={t.listen.emptyTitle} body={t.listen.emptyBody} action={{ label: t.flow.close, onClick: close }} />
      </div>
    );
  }

  const ratio = done ? 1 : (index + (pausing ? 1 : 0.5)) / hanzi.length;
  return (
    <div className={styles.night} data-theme="night">
      <button className={styles.close} aria-label={t.flow.close} onClick={close}>
        <Icon name="close" size={24} />
      </button>
      <h2 className={styles.title}>{t.listen.title}</h2>
      <div className={styles.stage} aria-live="polite">
        <CloneTag kind={voice} />
        {done ? (
          <p className={styles.done}>{t.listen.done}</p>
        ) : (
          <>
            <p className={styles.hanzi} lang="zh-CN">
              {hanzi[index]}
            </p>
            <p className={styles.repeat} aria-hidden={!pausing} data-visible={pausing}>
              {t.listen.repeat}
            </p>
          </>
        )}
      </div>
      <div
        className={styles.progress}
        role="progressbar"
        aria-label={t.listen.progress(Math.min(index + 1, hanzi.length), hanzi.length)}
        aria-valuemin={0}
        aria-valuemax={hanzi.length}
        aria-valuenow={done ? hanzi.length : index + 1}
      >
        <div className={styles.fill} style={{ width: `${ratio * 100}%` }} />
      </div>
      {done ? (
        <Button onClick={close}>{t.listen.finish}</Button>
      ) : (
        <div className={styles.controls}>
          <button className={styles.step} onClick={() => jump(index - 1)}>
            {t.listen.prev}
          </button>
          <PlayButton playing={playing} onToggle={() => setPlaying((p) => !p)} />
          <button className={styles.step} onClick={() => jump(index + 1)}>
            {t.listen.next}
          </button>
        </div>
      )}
      <p className={styles.hint}>{t.listen.screenOff}</p>
    </div>
  );
}
