import { t } from '../content/ru';
import styles from './CloneTag.module.css';

/** Kennzeichnet die Herkunft einer Stimme: Klon, Muster oder Gesprächspartner. */
export function CloneTag({ kind }: { kind: 'clone' | 'sample' | 'partner' }) {
  return <span className={styles.tag}>{t.trainer[kind]}</span>;
}
