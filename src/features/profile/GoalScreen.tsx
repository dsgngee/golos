import { useNav } from '../../app/navigation';
import { t } from '../../content/ru';
import { useStudy } from '../../store/study';
import { Icon } from '../../ui/icons';
import { NavBar } from '../../ui/NavBar';
import { GOALS, LEVELS } from '../onboarding/steps';
import styles from './ProfileScreen.module.css';

function Option({ selected, onClick, children }: { selected: boolean; onClick(): void; children: string }) {
  return (
    <li>
      <button type="button" className={`${styles.choice} ${selected ? styles.chosen : ''}`} aria-pressed={selected} onClick={onClick}>
        <span className={styles.rowLabel}>{children}</span>
        <span className={styles.check}>{selected && <Icon name="check" size={18} />}</span>
      </button>
    </li>
  );
}

/** Ziel und Niveau wie im Onboarding; die Änderung wirkt sofort auf den Kurs und die Bereitschaft. */
export function GoalScreen() {
  const pop = useNav((s) => s.pop);
  const goal = useStudy((s) => s.goal);
  const level = useStudy((s) => s.level);

  return (
    <div className={styles.screen}>
      <NavBar title={t.profile.goalTitle} onBack={pop} />
      <div className={styles.body}>
        <section className={styles.group} aria-label={t.profile.goalHeading}>
          <h2 className={styles.groupTitle}>{t.profile.goalHeading}</h2>
          <ul>
            {GOALS.map((g) => (
              <Option key={g} selected={g === goal} onClick={() => useStudy.getState().setGoal(g)}>
                {t.onboarding.goals[g]}
              </Option>
            ))}
          </ul>
        </section>
        <section className={styles.group} aria-label={t.profile.levelHeading}>
          <h2 className={styles.groupTitle}>{t.profile.levelHeading}</h2>
          <ul>
            {LEVELS.map((l) => (
              <Option key={l} selected={l === level} onClick={() => useStudy.getState().setLevel(l)}>
                {t.onboarding.levels[l]}
              </Option>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
