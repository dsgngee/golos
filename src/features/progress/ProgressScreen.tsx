import { t } from '../../content/ru';
import styles from '../profile/ProfileScreen.module.css';

export function ProgressScreen() {
  return (
    <div className={styles.page}>
      <h1 className={styles.titleXL}>{t.tabs.progress}</h1>
    </div>
  );
}
