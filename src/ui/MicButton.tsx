import { t } from '../content/ru';
import { Icon } from './icons';
import styles from './MicButton.module.css';

interface Props {
  state: 'idle' | 'recording' | 'processing' | 'disabled';
  onPress(): void;
  /** Roher RMS-Pegel (Sprache liegt typisch bei 0,05 bis 0,3); `null` = keine Messung. */
  level: number | null;
  /** Bereit und wartet auf den Nutzer: ein ruhiger Puls lenkt den Blick auf die Taste. */
  pulse?: boolean;
  /** Id eines Textes, der sagt, was gesagt werden soll (z. B. die Sprechblase der Sitzung). */
  describedBy?: string;
}

/** Mikrofontaste, 76 px. Bei der Aufnahme zeigt sie ein Stopp-Quadrat und einen Ring, der dem Pegel folgt. */
export function MicButton({ state, onPress, level, pulse = false, describedBy }: Props) {
  const recording = state === 'recording';
  const scaled = level === null ? 0 : Math.min(1, Math.max(0, level * 4));
  const label = recording ? t.session.stop : state === 'processing' ? t.session.processing : t.session.record;
  return (
    <span className={styles.wrap}>
      {pulse && state === 'idle' && <span className={styles.pulse} aria-hidden="true" />}
      {recording && <span className={styles.ring} aria-hidden="true" style={{ transform: `scale(${1 + scaled * 0.45})` }} />}
      <button
        type="button"
        className={styles.btn}
        aria-label={label}
        aria-describedby={describedBy}
        aria-busy={state === 'processing' || undefined}
        disabled={state === 'disabled' || state === 'processing'}
        onClick={onPress}
      >
        {recording ? (
          <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
            <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" />
          </svg>
        ) : (
          <Icon name="mic" size={30} />
        )}
      </button>
    </span>
  );
}
