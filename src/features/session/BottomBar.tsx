import { t } from '../../content/ru';
import { CloneTag } from '../../ui/CloneTag';
import { Icon } from '../../ui/icons';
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
}

/** Feste Leiste der Sitzung und des Dialogs: Klon · Mikrofon · eigene letzte Aufnahme. */
export function BottomBar({ voice, onClone, mic, onMic, level, onMe, meEnabled, cloneHint, cloneEnabled = true }: Props) {
  const label = cloneHint ? t.session.hint : voice === 'clone' ? t.session.clone : t.session.sample;
  return (
    <div className={styles.bar} role="group" aria-label={t.session.bar}>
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
        <span className={styles.sideLabel} aria-hidden="true">
          {label} <CloneTag kind={voice} />
        </span>
      </button>
      <MicButton state={mic} onPress={onMic} level={level} />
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
