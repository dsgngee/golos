import type { ReactNode } from 'react';
import { t } from '../../content/ru';
import { CloneTag } from '../../ui/CloneTag';
import { Icon, type IconName } from '../../ui/icons';
import { MicButton } from '../../ui/MicButton';
import styles from './session.module.css';

interface Props {
  voice: 'clone' | 'sample';
  onClone(): void;
  mic: 'idle' | 'recording' | 'processing' | 'disabled';
  onMic(): void;
  level: number | null;
  onMe(): void;
  meEnabled: boolean;
  /** Wiederholung vor dem Aufdecken: der Klon-Knopf ist ein Hinweis und heißt entsprechend. */
  cloneHint: boolean;
  cloneEnabled?: boolean;
  /**
   * Sitzung: eigener Mittelknopf (Mikrofon, Hören oder Weiter) statt der Mikrofontaste, darunter `under`
   * (Name des Knopfs oder `t.session.again`). Ohne `center` zeigt die Leiste die Mikrofontaste wie im Dialog.
   */
  center?: ReactNode;
  under?: ReactNode;
  /** Sprechblase über dem Mittelknopf; `live` = Aufnahme läuft (Akzentfarbe). */
  prompt?: { id: string; text: string; live?: boolean };
}

/** Feste Leiste der Sitzung und des Dialogs: Klon · Mittelknopf · eigene letzte Aufnahme. */
export function BottomBar({ voice, onClone, mic, onMic, level, onMe, meEnabled, cloneHint, cloneEnabled = true, center, under, prompt }: Props) {
  const label = cloneHint ? t.session.hint : voice === 'clone' ? t.session.clone : t.session.sample;
  return (
    <div className={styles.bar} role="group" aria-label={t.session.bar}>
      {prompt && (
        <p key={prompt.text} id={prompt.id} className={`${styles.bubble} ${prompt.live ? styles.bubbleLive : ''}`}>
          {prompt.text}
        </p>
      )}
      <button
        type="button"
        className={styles.side}
        onClick={onClone}
        disabled={!cloneEnabled}
        aria-label={cloneHint ? `${label} · ${t.trainer[voice]}` : label}
      >
        <span className={styles.sideCircle} aria-hidden="true">
          <Icon name={cloneHint ? 'hint' : 'play'} size={cloneHint ? 22 : 16} />
        </span>
        {/* Unter dem Knopf nur das Etikett der Stimme; der Name steht in der Ansage. Als Hinweis bleibt das Wort. */}
        <span className={styles.sideLabel} aria-hidden="true">
          {cloneHint && t.session.hint} <CloneTag kind={voice} filled />
        </span>
      </button>
      {center ? (
        <div className={styles.center}>
          {center}
          <div className={styles.under}>{under}</div>
        </div>
      ) : (
        <MicButton state={mic} onPress={onMic} level={level} />
      )}
      <button type="button" className={styles.side} onClick={onMe} disabled={!meEnabled} aria-label={t.session.me}>
        <span className={styles.sideCircle} aria-hidden="true">
          <Icon name="play" size={16} />
        </span>
        <span className={styles.sideLabel} aria-hidden="true">
          {t.session.me}
        </span>
      </button>
    </div>
  );
}

/** Runder Mittelknopf ohne Mikrofon: Hören, Weiter, nächste Phrase. Der Name steht darunter in `under`. */
export function RoundButton({ icon, label, onPress, busy = false }: { icon: IconName; label: string; onPress(): void; busy?: boolean }) {
  return (
    <button type="button" className={styles.round} aria-label={label} aria-busy={busy || undefined} disabled={busy} onClick={onPress}>
      <Icon name={icon} size={icon === 'play' ? 26 : 30} />
    </button>
  );
}
