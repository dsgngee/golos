import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { estimateMs } from '../../audio/estimate';
import { playClip } from '../../audio/playClip';
import { cancelSpeech, speak } from '../../audio/speech';
import { useNav } from '../../app/navigation';
import { t } from '../../content/ru';
import { CHAT_PARTNER, chatTopics, topicById, type ChatLine } from '../../data/chat';
import { currentAnswer, useChat, type ChatFix, type ChatMsg } from '../../store/chat';
import { useClips } from '../../store/clips';
import { useProto } from '../../store/proto';
import { useSettings } from '../../store/settings';
import { useVoice, voiceLabel } from '../../store/voice';
import { Button } from '../../ui/Button';
import { CloneTag } from '../../ui/CloneTag';
import { Icon } from '../../ui/icons';
import { PrototypeHint } from '../../ui/PrototypeHint';
import { Sheet } from '../../ui/Sheet';
import { useRecorder } from '../session/useRecorder';
import styles from './chat.module.css';

const duration = (ms: number) => {
  const s = Math.max(1, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

type SheetState = { title: string; line: ChatLine; note?: string } | null;

/** Freier Chat mit der KI (Variante A, Messenger): Der Einstieg passiert im Chat selbst. */
export function ChatScreen() {
  const chat = useChat();
  const active = useNav((s) => s.tab === 'chat');
  const rate = useSettings((s) => s.sampleRate);
  const voice = voiceLabel(useVoice((s) => s.clone));

  const [text, setText] = useState('');
  const [shownRu, setShownRu] = useState<ReadonlySet<number>>(new Set());
  const [sheet, setSheet] = useState<SheetState>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [silentTts, setSilentTts] = useState(false);
  const spoken = useRef(new Set<number>());
  const endRef = useRef<HTMLDivElement>(null);

  const rec = useRecorder(`chat:${chat.topicId ?? 'start'}:${chat.turn}`);
  const recording = rec.state === 'recording';
  const processing = rec.state === 'processing';
  const blocked = rec.state === 'denied' || rec.state === 'unavailable';

  const say = useCallback(
    (line: string, who: 'partner' | 'clone' | 'sample', slow = false) =>
      void speak(line, { voice: who, rate: slow ? 'slow' : rate }).then((r) => r.silent && setSilentTts(true)),
    [rate],
  );

  // Der Partner spricht jede neue Nachricht einmal, solange der Tab offen ist.
  const lastPartner = [...chat.messages].reverse().find((m) => m.from === 'partner' && m.kind === 'line');
  useEffect(() => {
    if (!active || !lastPartner || lastPartner.kind !== 'line' || spoken.current.has(lastPartner.id)) return;
    spoken.current.add(lastPartner.id);
    say(lastPartner.line.hanzi, 'partner');
  }, [active, lastPartner, say]);

  // Tab verlassen: Wiedergabe stoppen. Nur beim Wechsel, nicht beim Start (der Screen ist immer montiert).
  const wasActive = useRef(active);
  useEffect(() => {
    if (wasActive.current && !active) cancelSpeech();
    wasActive.current = active;
  }, [active]);

  // Ergebnis der Aufnahme: Stille gilt als nicht erkannt, sonst geht die Sprachnachricht raus.
  useEffect(() => {
    if (!rec.result) return;
    if (rec.result.silent || useProto.getState().forceUnrecognized) {
      setNotice(t.chat.unrecognized);
      return;
    }
    const clip = useClips.getState().clips.find((c) => c.id === rec.result?.clipId);
    setNotice(null);
    useChat.getState().sendVoice({ clipId: clip?.id, durationMs: clip?.durationMs ?? 2000 });
  }, [rec.result]);

  useEffect(() => {
    if (rec.state === 'error') setNotice(t.mic.error);
    if (blocked) setNotice(t.mic.denied);
  }, [rec.state, blocked]);

  // Verlauf folgt der neuesten Nachricht; in jsdom fehlt scrollIntoView.
  useEffect(() => {
    const el = endRef.current;
    if (!el || typeof el.scrollIntoView !== 'function') return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    // Erst nach dem Layout: Beim Ende verschwindet die Eingabeleiste und der Verlauf wird höher.
    const frame = requestAnimationFrame(() => el.scrollIntoView({ block: 'end', behavior: reduced ? 'auto' : 'smooth' }));
    return () => cancelAnimationFrame(frame);
  }, [chat.messages.length, chat.typing, chat.ended, notice]);

  const toggleRu = (id: number) =>
    setShownRu((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim() || chat.typing) return;
    chat.sendText(text);
    setText('');
    setNotice(null);
  };

  // Neues Gespräch im selben Chat: als eigene Nachricht, wie wenn man es tippt.
  const newChat = () => {
    setNotice(null);
    chat.sendText(t.chat.newChatSays);
  };

  const openFix = (fix: ChatFix) =>
    setSheet({ title: fix.kind === 'slip' ? t.chat.slipTitle : t.chat.translateTitle, line: fix.better, note: fix.note });
  const hint = currentAnswer(chat);
  const topic = chat.topicId ? topicById(chat.topicId) : null;
  const canAnswer = !chat.typing;
  // Themen-Chips nur unter der jüngsten Frage nach dem Thema.
  const topicsAt = chat.topicId ? -1 : ([...chat.messages].reverse().find((m) => m.kind === 'line' && m.topics)?.id ?? -1);
  const offerSkip = blocked || rec.state === 'error';

  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <span className={styles.avatar} lang="zh-CN" aria-hidden="true">
          {CHAT_PARTNER.initial}
        </span>
        <div className={styles.who}>
          <h1 className={styles.name}>{CHAT_PARTNER.name}</h1>
          <span className={styles.sub}>
            {t.chat.partnerRole} · {topic ? topic.title.toLowerCase() : t.chat.noTopic}
          </span>
        </div>
        <button type="button" className={styles.iconBtn} aria-label={t.chat.close} onClick={() => useNav.getState().back()}>
          <Icon name="close" size={24} />
        </button>
      </header>

      <div className={styles.scroll} role="log" aria-label={t.tabs.chat}>
        <div className={styles.feed}>
          {chat.messages.map((m) =>
            m.kind === 'summary' ? (
              <Summary
                key={m.id}
                m={m}
                voice={voice}
                onListen={(line) => say(line, voice)}
                // Neu starten nur von der jüngsten Zusammenfassung aus, solange kein neues Gespräch läuft.
                onNew={chat.ended && m.id === chat.messages.at(-1)?.id && canAnswer ? newChat : undefined}
              />
            ) : (
            <Message
              key={m.id}
              m={m}
              ruShown={shownRu.has(m.id)}
              onToggleRu={() => toggleRu(m.id)}
              onPlay={(line) => say(line, 'partner')}
              onFix={openFix}
              topicOpen={m.id === topicsAt && canAnswer}
              onTopic={(id) => chat.chooseTopic(id)}
            />
            ),
          )}
          {chat.typing && (
            <div className={styles.typing} role="status" aria-label={t.chat.typing(CHAT_PARTNER.name)}>
              <i />
              <i />
              <i />
            </div>
          )}
          {(notice || silentTts) && (
            <div className={styles.notice} role="status">
              {notice && <p>{notice}</p>}
              {silentTts && <p>{t.speech.silent}</p>}
              {offerSkip && canAnswer && (
                <PrototypeHint onClick={() => useChat.getState().sendVoice({ durationMs: 2500 })}>{t.chat.withoutMic}</PrototypeHint>
              )}
            </div>
          )}
          <div ref={endRef} />
        </div>
      </div>

      <div className={styles.bar}>
          {chat.topicId && !chat.ended && (
            <div className={styles.chips}>
              <button type="button" className={styles.chip} disabled={!hint || !canAnswer} onClick={() => hint && setSheet({ title: t.chat.hintTitle, line: hint })}>
                <Icon name="hint" size={16} />
                {t.chat.hint}
              </button>
              <button
                type="button"
                className={styles.chip}
                disabled={!lastPartner}
                onClick={() => lastPartner?.kind === 'line' && say(lastPartner.line.hanzi, 'partner', true)}
              >
                {t.chat.slower}
              </button>
              <button type="button" className={styles.chip} onClick={() => chat.end()}>
                {t.chat.finish}
              </button>
            </div>
          )}
          <form className={styles.inputRow} onSubmit={submit}>
            {recording || processing ? (
              <div className={styles.recording} role="status">
                <span className={styles.dot} aria-hidden="true" />
                {recording ? t.chat.recording : t.chat.processing}
              </div>
            ) : (
              <>
                <label htmlFor="chat-input" className={styles.srOnly}>
                  {t.chat.inputLabel}
                </label>
                <input
                  id="chat-input"
                  className={styles.input}
                  placeholder={chat.ended ? t.chat.placeholderEnded : t.chat.placeholder}
                  autoComplete="off"
                  enterKeyHint="send"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                />
              </>
            )}
            {text.trim() && !recording && !processing ? (
              <button type="submit" className={styles.round} aria-label={t.chat.send} disabled={!canAnswer}>
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M12 19V5M6 11l6-6 6 6" />
                </svg>
              </button>
            ) : (
              <span className={styles.micWrap}>
                {recording && (
                  <span
                    className={styles.ring}
                    aria-hidden="true"
                    style={{ transform: `scale(${1 + Math.min(1, (rec.level ?? 0) * 4) * 0.4})` }}
                  />
                )}
                <button
                  type="button"
                  className={styles.round}
                  aria-label={recording ? t.chat.stop : t.chat.record}
                  aria-busy={processing || undefined}
                  disabled={processing || (!recording && !canAnswer)}
                  onClick={() => {
                    setNotice(null);
                    if (recording) rec.stop();
                    else rec.start();
                  }}
                >
                  {recording ? (
                    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                      <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" />
                    </svg>
                  ) : (
                    <Icon name="mic" size={24} />
                  )}
                </button>
              </span>
            )}
          </form>
        </div>

      <Sheet open={sheet !== null} onClose={() => setSheet(null)} title={sheet?.title}>
        {sheet && (
          <div className={styles.sheetBody}>
            <p className={styles.sheetHanzi} lang="zh-CN">
              {sheet.line.hanzi}
            </p>
            <p className={styles.pinyin}>{sheet.line.pinyin}</p>
            <p className={styles.sheetRu}>{sheet.line.ru}</p>
            {sheet.note && <p className={styles.note}>{sheet.note}</p>}
            <Button variant="outline" onClick={() => say(sheet.line.hanzi, voice)} trailing={<CloneTag kind={voice} />}>
              {t.chat.listen}
            </Button>
          </div>
        )}
      </Sheet>
    </div>
  );
}

function Wave({ bars }: { bars: number }) {
  return (
    <span className={styles.wave} aria-hidden="true">
      {Array.from({ length: bars }, (_, i) => (
        <i key={i} />
      ))}
    </span>
  );
}

interface MessageProps {
  m: Exclude<ChatMsg, { kind: 'summary' }>;
  ruShown: boolean;
  onToggleRu(): void;
  onPlay(hanzi: string): void;
  onFix(fix: ChatFix): void;
  topicOpen: boolean;
  onTopic(id: string): void;
}

function Message({ m, ruShown, onToggleRu, onPlay, onFix, topicOpen, onTopic }: MessageProps) {
  const clipUrl = useClips((s) => (m.kind === 'voice' && m.clipId ? s.clips.find((c) => c.id === m.clipId)?.url : undefined));

  if (m.from === 'partner') {
    return (
      <div className={styles.partnerRow}>
        <div className={styles.partner}>
          <div className={styles.audio}>
            <button type="button" className={styles.play} aria-label={t.chat.play} onClick={() => onPlay(m.line.hanzi)}>
              <span className={styles.playDot}>
                <Icon name="play" size={12} />
              </span>
            </button>
            <Wave bars={12} />
            <span className={styles.dur}>{duration(estimateMs(m.line.hanzi))}</span>
          </div>
          <p className={styles.hanzi} lang="zh-CN">
            {m.line.hanzi}
          </p>
          <p className={styles.pinyin}>{m.line.pinyin}</p>
          {ruShown && <p className={styles.ru}>{m.line.ru}</p>}
          <button type="button" className={styles.link} aria-expanded={ruShown} onClick={onToggleRu}>
            {ruShown ? t.chat.hideTranslation : t.chat.translation}
          </button>
        </div>
        {m.topics && topicOpen && (
          <div className={styles.topics}>
            <div className={styles.topicChips} role="group" aria-label={t.chat.topics}>
              {chatTopics.map((x) => (
                <button key={x.id} type="button" className={styles.topic} onClick={() => onTopic(x.id)}>
                  {x.title}
                </button>
              ))}
            </div>
            <p className={styles.topicsHint}>{t.chat.topicsHint}</p>
          </div>
        )}
      </div>
    );
  }

  const fixLabel = m.fix ? (m.fix.kind === 'slip' ? t.chat.fixSlip : t.chat.fixTranslate) : '';
  return (
    <div className={styles.userRow}>
      <div className={styles.user}>
        {m.kind === 'voice' ? (
          <>
            <div className={styles.audio}>
              <button
                type="button"
                className={styles.playInverse}
                aria-label={t.chat.playMine}
                disabled={!clipUrl}
                onClick={() => clipUrl && void playClip(clipUrl)}
              >
                <span className={styles.playDot}>
                  <Icon name="play" size={12} />
                </span>
              </button>
              <Wave bars={14} />
              <span className={styles.durInverse}>{duration(m.durationMs)}</span>
            </div>
            <p className={styles.userHanzi} lang="zh-CN">
              {m.hanzi}
            </p>
          </>
        ) : (
          <p className={styles.userText}>{m.text}</p>
        )}
      </div>
      {m.fix && (
        <button type="button" className={styles.fix} onClick={() => m.fix && onFix(m.fix)}>
          <span className={styles.fixLabel}>{fixLabel}</span>
          <span lang="zh-CN" className={styles.fixHanzi}>
            {m.fix.better.hanzi}
          </span>
          <Icon name="chevronRight" size={14} />
        </button>
      )}
    </div>
  );
}

function Summary({
  m,
  onListen,
  voice,
  onNew,
}: {
  m: Extract<ChatMsg, { kind: 'summary' }>;
  onListen(hanzi: string): void;
  voice: 'clone' | 'sample';
  /** Fehlt bei älteren Zusammenfassungen im Verlauf. */
  onNew?(): void;
}) {
  const topic = topicById(m.topicId);
  const { replies, fixes } = m;
  return (
    <section className={styles.summary} aria-label={t.chat.summaryTitle}>
      <h2 className={styles.summaryTitle}>{t.chat.summaryTitle}</h2>
      <p className={styles.summaryMeta}>
        {topic.title} · {t.chat.summaryMeta(replies)}
      </p>

      {replies > 0 && <h3 className={styles.label}>{t.chat.practice}</h3>}
      {replies === 0 ? null : fixes.length === 0 ? (
        <p className={styles.note}>{t.chat.allGood}</p>
      ) : (
        fixes.map((f) => (
          <div key={f.better.hanzi} className={styles.practice}>
            <p className={styles.sheetHanzi} lang="zh-CN">
              {f.better.hanzi}
            </p>
            <p className={styles.pinyin}>{f.better.pinyin}</p>
            {f.note && <p className={styles.note}>{f.note}</p>}
            <button type="button" className={styles.listen} onClick={() => onListen(f.better.hanzi)}>
              <Icon name="play" size={12} />
              {t.chat.listen}
              <CloneTag kind={voice} />
            </button>
          </div>
        ))
      )}

      <h3 className={styles.label}>{t.chat.words}</h3>
          <ul className={styles.words}>
            {topic.words.map((w) => (
              <li key={w.hanzi} className={styles.word}>
                <span className={styles.wordHanzi} lang="zh-CN">
                  {w.hanzi}
                </span>
                <span className={styles.wordText}>
                  <span className={styles.muted}>{w.pinyin}</span> · {w.ru}
                </span>
              </li>
            ))}
          </ul>

      {onNew && (
        <>
          <Button onClick={onNew}>{t.chat.newChat}</Button>
          <p className={styles.note}>{t.chat.restartHint}</p>
        </>
      )}
    </section>
  );
}
