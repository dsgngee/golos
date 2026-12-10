import { t } from '../../content/ru';
import styles from '../profile/ProfileScreen.module.css';

export function TodayScreen() {
  return (
    <div className={styles.page}>
      <h1 className={styles.titleXL}>{t.tabs.today}</h1>
    </div>
  );
}
