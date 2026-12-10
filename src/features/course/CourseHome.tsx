import { t } from '../../content/ru';
import styles from '../profile/ProfileScreen.module.css';

export function CourseHome() {
  return (
    <div className={styles.page}>
      <h1 className={styles.titleXL}>{t.tabs.course}</h1>
    </div>
  );
}
