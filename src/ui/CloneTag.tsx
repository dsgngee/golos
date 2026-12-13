import { t } from '../content/ru';
import styles from './CloneTag.module.css';

/**
 * Kennzeichnet die Herkunft einer Stimme: Klon, Muster oder Gesprächspartner. `filled` (Leiste der Sitzung): Fläche statt
 * Rahmen, damit das Etikett unter einem runden Knopf nicht selbst wie ein Knopf aussieht.
 */
export function CloneTag({ kind, filled = false }: { kind: 'clone' | 'sample' | 'partner'; filled?: boolean }) {
  return <span className={`${styles.tag} ${filled ? styles.filled : ''}`}>{t.trainer[kind]}</span>;
}
