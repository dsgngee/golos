import { t } from '../../content/ru';
import styles from './ProfileScreen.module.css';
import { PrototypeMenu } from './PrototypeMenu';

export function ProfileScreen() {
  return (
    <div className={styles.page}>
      <h1 className={styles.titleXL}>{t.profile.title}</h1>
      <PrototypeMenu />
    </div>
  );
}
