import { useCallback, useEffect, useRef, useState } from 'react';
import { playClip } from '../../audio/playClip';
import { cancelSpeech, speak } from '../../audio/speech';
import { t } from '../../content/ru';
import { dialogs } from '../../data/dialogs';
import type { Grade } from '../../data/types';
import { useClips } from '../../store/clips';
import { useFlow } from '../../store/flow';
import { useProto } from '../../store/proto';
import { useSettings } from '../../store/settings';
import { useVoice, voiceLabel } from '../../store/voice';
import { Bubble } from '../../ui/Bubble';
import { Button } from '../../ui/Button';
import { CloneTag } from '../../ui/CloneTag';
import { EmptyState } from '../../ui/EmptyState';
import { GradeChip } from '../../ui/GradeChip';
import { Icon } from '../../ui/icons';
import { PrototypeHint } from '../../ui/PrototypeHint';
import { Sheet } from '../../ui/Sheet';
import { ToneCurve } from '../../ui/ToneCurve';
import { BottomBar } from '../session/BottomBar';
import { SKIP_AFTER_UNRECOGNIZED } from '../session/machine';
import { useRecorder } from '../session/useRecorder';
import styles from './dialog.module.css';

/** KI-Dialog als Chat: Partner spricht, der Klon sagt die Antwort vor, dann spricht die Nutzerin selbst. */
export function DialogFlow({ id }: { id: string }) {
  const close = useFlow((s) => s.close);
  const dialog = dialogs.find((d) => d.id === id);
  if (!dialog) {
    return (
      <div className={styles.emptyWrap}>
        <EmptyState title={t.dialog.notFoundTitle} body={t.dialog.notFoundBody} action={{ label: t.common.close, onClick: close }} />
      </div>
    );
  }
  return <DialogChat dialog={dialog} />;
}

type Answer = Grade;

function DialogChat({ dialog }: { dialog: (typeof dialogs)[number] }) {
  const close = useFlow((s) => s.close);
  const clone = useVoice((s) => s.clone);
  const sampleRate = useSettings((s) => s.sampleRate);
  const voice = voiceLabel(clone);
  const total = dialog.turns.length;

  const [turn, setTurn] = useState(0);
  // Antwort je Zug; `unrecognized` hält den Zug offen und wird beim nächsten Versuch ersetzt.
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [cloneShown, setCloneShown] = useState(-1);
  const [cloneDone, setCloneDone] = useState(-1);
  const [sheetTurn, setSheetTurn] = useState<number | null>(null);
  const [silentNotice, setSilentNotice] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // Nicht erkannte Antworten in Folge im aktuellen Zug.
  const [misses, setMisses] = useState(0);
  const silentSeen = useRef(false);
  const aliveRef = useRef(true);
  const endRef = useRef<HTMLDivElement>(null);

  const finished = turn >= total;
  const phraseId = `dialog:${dialog.id}:${Math.min(turn, total - 1)}`;
  const rec = useRecorder(phraseId);
  const myClips = useClips((s) => s.clips.filter((c) => c.phraseId === phraseId).length);

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      cancelSpeech();
    };
  }, []);

  const say = useCallback(
    (text: string, who: 'partner' | 'clone' | 'sample') =>
      speak(text, { voice: who, rate: sampleRate }).then((r) => {
        if (aliveRef.current && r.silent && !silentSeen.current) {
          silentSeen.current = true;
          setSilentNotice(true);
        }
        return r;
      }),
    [sampleRate],
  );

  // Der Partner spricht beim Betreten eines Zugs einmal automatisch.
  useEffect(() => {
    if (finished) return;
    void say(dialog.turns[turn].partner.hanzi, 'partner');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn, finished]);

  const answer = useCallback(
    (grade: Answer) => {
      setAttempt((a) => a + 1);
      setMisses((m) => (grade === 'unrecognized' ? m + 1 : 0));
      setAnswers((prev) => {
        const next = prev.slice(0, turn);
        next[turn] = grade;
        return next;
      });
      if (grade !== 'unrecognized') setTurn((n) => n + 1);
    },
    [turn],
  );

  useEffect(() => {
    if (!rec.result || finished) return;
    const silent = rec.result.silent || useProto.getState().forceUnrecognized;
    answer(silent ? 'unrecognized' : dialog.turns[turn].user.grade);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rec.result]);

  useEffect(() => {
    if (rec.state === 'error') setAttempt((a) => a + 1);
  }, [rec.state]);

  // Verlauf folgt dem aktuellen Zug; in jsdom fehlt scrollIntoView.
  useEffect(() => {
    const el = endRef.current;
    if (!el || typeof el.scrollIntoView !== 'function') return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
  }, [turn, cloneShown, answers]);

  const onClone = () => {
    const i = turn;
    setCloneShown(i);
    void say(dialog.turns[i].user.hanzi, voice).then(() => aliveRef.current && setCloneDone((d) => Math.max(d, i)));
  };
  const onMe = () => {
    const last = useClips.getState().forPhrase(phraseId).at(-1);
    if (last) void playClip(last.url);
  };

  const head = (counter: string) => (
    <header className={styles.head}>
      <button type="button" className={styles.close} aria-label={t.flow.close} onClick={close}>
        <Icon name="close" size={24} />
      </button>
      <span className={styles.counter}>{counter}</span>
    </header>
  );

  if (finished) {
    const hardest = dialog.turns.find((x) => x.user.grade === 'work');
    const restart = () => {
      cancelSpeech();
      setTurn(0);
      setAnswers([]);
      setCloneShown(-1);
      setCloneDone(-1);
      setSheetTurn(null);
      setAttempt(0);
      setMisses(0);
      setSilentNotice(false);
      silentSeen.current = false;
    };
    return (
      <>
        {head(t.dialog.header(dialog.title, total, total))}
        <div className={styles.scroll}>
          <section className={styles.summary}>
            <h2 className={styles.summaryTitle}>{t.dialog.done}</h2>
            <div className={styles.hardest}>
              <span className={styles.label}>{hardest ? t.dialog.hardest : t.dialog.noHardest}</span>
              {hardest && (
                <>
                  <p className={styles.cue}>{hardest.user.cue}</p>
                  {hardest.user.focus && <p className={styles.lead}>{hardest.user.focus.text}</p>}
                </>
              )}
            </div>
            <div className={styles.actions}>
              <Button onClick={close}>{t.dialog.finish}</Button>
              <Button variant="outline" onClick={restart}>
                {t.dialog.repeat}
              </Button>
            </div>
          </section>
        </div>
      </>
    );
  }

  const blocked = rec.state === 'denied' || rec.state === 'unavailable';
  const micReady = cloneDone >= turn;
  // Wiederholt nicht erkannt oder Aufnahmefehler: derselbe Prototyp-Weg wie bei verweigertem Mikrofon.
  const offerSkip = misses >= SKIP_AFTER_UNRECOGNIZED || rec.state === 'error';
  const skip = <PrototypeHint onClick={() => answer(dialog.turns[turn].user.grade)}>{t.session.continueWithout}</PrototypeHint>;
  const mic = rec.state === 'recording' ? 'recording' : rec.state === 'processing' ? 'processing' : micReady ? 'idle' : 'disabled';
  const notices: string[] = [];
  if (answers[turn] === 'unrecognized') notices.push(t.session.unrecognized);
  if (rec.state === 'error') notices.push(t.mic.error);
  if (silentNotice) notices.push(t.speech.silent);

  const visible = dialog.turns.slice(0, turn + 1);
  const sheet = sheetTurn === null ? null : dialog.turns[sheetTurn].user;

  return (
    <>
      {head(t.dialog.header(dialog.title, turn + 1, total))}
      <div className={styles.scroll}>
        <div className={styles.chat}>
          {visible.map((x, i) => {
            const a = answers[i];
            const current = i === turn;
            return (
              <div key={i} className={styles.exchange}>
                <div className={`${styles.row} ${styles.rowPartner}`}>
                  <span className={styles.role}>
                    {x.partner.role} <CloneTag kind="partner" />
                  </span>
                  <Bubble who="partner">
                    <p lang="zh" className={styles.hanzi}>
                      {x.partner.hanzi}
                    </p>
                    <p className={styles.ru}>{x.partner.ru}</p>
                  </Bubble>
                </div>
                {current && (
                  <div className={styles.turn}>
                    <p className={styles.turnTitle}>{t.dialog.yourTurn}</p>
                    <p className={styles.cue}>{x.user.cue}</p>
                    <p className={styles.hint}>{t.dialog.turnHint}</p>
                  </div>
                )}
                {cloneShown >= i && (
                  <div className={`${styles.row} ${styles.rowClone}`}>
                    <Bubble who="clone">
                      <span className={styles.tagLine}>
                        <CloneTag kind={voice} />
                      </span>
                      <p lang="zh" className={styles.hanzi}>
                        {x.user.hanzi}
                      </p>
                    </Bubble>
                  </div>
                )}
                {a && (
                  <div className={`${styles.row} ${styles.rowUser}`}>
                    <Bubble who="user">
                      <div className={styles.userLine}>
                        <span className={styles.wave} aria-hidden="true">
                          <i /> <i /> <i /> <i /> <i /> <i /> <i />
                        </span>
                        {a === 'unrecognized' ? (
                          <GradeChip grade={a} />
                        ) : (
                          <button type="button" className={styles.chipBtn} aria-label={t.dialog.analysisOpen} onClick={() => setSheetTurn(i)}>
                            <GradeChip grade={a} />
                          </button>
                        )}
                      </div>
                    </Bubble>
                  </div>
                )}
              </div>
            );
          })}
          {blocked && (
            <div className={styles.blocked}>
              <p className={styles.lead}>{t.mic.denied}</p>
              {/* Weiter ohne Aufnahme erst nach dem Klon, wie das Mikrofon selbst. */}
              {micReady && <div>{skip}</div>}
            </div>
          )}
          {!blocked && offerSkip && micReady && <div>{skip}</div>}
          <div role="status" aria-live="polite" className={styles.status}>
            {notices.map((n) => (
              <p key={`${attempt}:${n}`}>{n}</p>
            ))}
          </div>
          <div ref={endRef} aria-hidden="true" />
        </div>
      </div>
      <BottomBar
        voice={voice}
        onClone={onClone}
        cloneHint={false}
        mic={mic}
        onMic={() => (rec.state === 'recording' ? rec.stop() : rec.start())}
        level={rec.level}
        onMe={onMe}
        meEnabled={myClips > 0}
      />
      <Sheet open={sheet !== null} onClose={() => setSheetTurn(null)} title={t.dialog.analysisTitle}>
        {sheet && (
          <div className={styles.analysis}>
            <ToneCurve syllables={sheet.syllables} highlight={sheet.focus?.syllable} compact />
            <p className={styles.lead}>{sheet.focus ? sheet.focus.text : t.dialog.noFocus}</p>
          </div>
        )}
      </Sheet>
    </>
  );
}
