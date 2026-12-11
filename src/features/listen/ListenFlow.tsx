import { useEffect, useMemo, useState } from 'react';
import { cancelSpeech, estimateMs, speak } from '../../audio/speech';
import { t } from '../../content/ru';
import { phraseById } from '../../data/phrases';
import { useFlow } from '../../store/flow';
import { useProto } from '../../store/proto';
import { useSettings } from '../../store/settings';
import { useVoice, voiceLabel } from '../../store/voice';
import { Button } from '../../ui/Button';
import { CloneTag } from '../../ui/CloneTag';
import { EmptyState } from '../../ui/EmptyState';
import { PlayButton } from '../../ui/PlayButton';
import { Sheet } from '../../ui/Sheet';
import { Icon } from '../../ui/icons';
import styles from './ListenFlow.module.css';
import { PAUSE_FACTOR, listenIds, listenMinutes, sameSource, sourceGroups, sourceLabel, unpracticedCount, type ListenSource } from './sources';

export { PAUSE_FACTOR } from './sources';

const TODAY: ListenSource = { type: 'today' };

/**
 * Passive Wiederholung ohne Bildschirm: Phrase hören, Pause zum Nachsprechen, nächste Phrase. Kein Mikrofon.
 * Standard ist die Auswahl des Tages; über die Quellenzeile lässt sich ein Kurs, Szenario oder Material wählen.
 */
export function ListenFlow({ initial }: { initial?: ListenSource }) {
  const close = useFlow((s) => s.close);
  const [source, setSource] = useState<ListenSource>(initial ?? TODAY);
  const [picking, setPicking] = useState(false);
  const label = sourceLabel(source, t.listen);
  const groups = picking ? sourceGroups(t.listen) : [];

  return (
    <div className={styles.night} data-theme="night">
      <button className={styles.close} aria-label={t.flow.close} onClick={close}>
        <Icon name="close" size={24} />
      </button>
      <h2 className={styles.title}>{t.listen.title}</h2>
      <button className={styles.source} aria-label={t.listen.source(label)} aria-haspopup="dialog" onClick={() => setPicking(true)}>
        <span className={styles.sourceText}>{label}</span>
        <Icon name="chevronDown" size={18} />
      </button>

      {/* Neue Quelle, neuer Player: Liste, Position und laufende Sprache starten frisch. */}
      <ListenPlayer key={JSON.stringify(source)} source={source} />

      <Sheet open={picking} onClose={() => setPicking(false)} title={t.listen.pickTitle}>
        {groups.map((g) => (
          <section key={g.title || 'today'} className={styles.pickGroup} aria-label={g.title || undefined}>
            {g.title && <h3 className={styles.pickHeading}>{g.title}</h3>}
            {g.options.map((o) => {
              const selected = sameSource(o.source, source);
              return (
                <button
                  key={JSON.stringify(o.source)}
                  className={styles.pickRow}
                  aria-current={selected ? 'true' : undefined}
                  onClick={() => {
                    setSource(o.source);
                    setPicking(false);
                  }}
                >
                  <span className={styles.pickLabel}>{o.label}</span>
                  <span className={styles.pickCount}>{t.course.phrasesCount(o.count)}</span>
                  <span className={styles.pickCheck} aria-hidden="true">
                    {selected && <Icon name="check" size={18} />}
                  </span>
                </button>
              );
            })}
          </section>
        ))}
      </Sheet>
    </div>
  );
}

function ListenPlayer({ source }: { source: ListenSource }) {
  const close = useFlow((s) => s.close);
  const clone = useVoice((s) => s.clone);
  const rate = useSettings((s) => s.sampleRate);
  const offline = useProto((s) => s.offline);
  // Die Liste wird einmal beim Öffnen festgelegt, damit der Fortschritt stabil bleibt.
  const [ids] = useState(() => listenIds(source));
  const hanzi = useMemo(() => ids.map((id) => phraseById(id).hanzi), [ids]);
  const [unpracticed] = useState(() => unpracticedCount(ids));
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
    const body =
      offline && source.type !== 'today'
        ? t.listen.emptyOffline
        : source.type === 'today' && sourceGroups(t.listen).length > 1
          ? `${t.listen.emptyBody} ${t.listen.emptyPick}`
          : t.listen.emptyBody;
    return <EmptyState title={t.listen.emptyTitle} body={body} action={{ label: t.flow.close, onClick: close }} />;
  }

  const ratio = done ? 1 : (index + (pausing ? 1 : 0.5)) / hanzi.length;
  return (
    <>
      <p className={styles.meta}>{t.listen.meta(hanzi.length, listenMinutes(hanzi, rate))}</p>
      {unpracticed > 0 && <p className={styles.note}>{t.listen.unpracticed}</p>}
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
    </>
  );
}
