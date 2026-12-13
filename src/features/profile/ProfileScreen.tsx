import { useNav } from '../../app/navigation';
import { t } from '../../content/ru';
import { useSettings } from '../../store/settings';
import { useVoice } from '../../store/voice';
import { Icon } from '../../ui/icons';
import { NavBar } from '../../ui/NavBar';
import { SegmentedControl } from '../../ui/SegmentedControl';
import { Toggle } from '../../ui/Toggle';
import styles from './ProfileScreen.module.css';
import { PrototypeMenu } from './PrototypeMenu';

const THEMES = ['light', 'dark', 'system'] as const;
const RATES = ['slow', 'normal'] as const;

export function ProfileScreen() {
  const push = useNav((s) => s.push);
  const pop = useNav((s) => s.pop);
  const clone = useVoice((s) => s.clone);
  const theme = useSettings((s) => s.theme);
  const sampleRate = useSettings((s) => s.sampleRate);
  const reminder = useSettings((s) => s.reminder);
  const reminderTime = useSettings((s) => s.reminderTime);
  const set = useSettings((s) => s.set);

  return (
    <div className={styles.screen}>
      <NavBar onBack={pop} />
      <div className={styles.page}>
      <h1 className={styles.titleXL}>{t.profile.title}</h1>

      <section className={styles.group} aria-label={t.profile.voiceRow}>
        <button className={styles.row} onClick={() => push({ name: 'profile.voice' })}>
          <span className={styles.rowLabel}>{t.profile.voiceRow}</span>
          <span className={styles.rowValue}>{t.voice.status[clone]}</span>
          <Icon name="chevronRight" size={18} />
        </button>
        <button className={styles.row} onClick={() => push({ name: 'profile.goal' })}>
          <span className={styles.rowLabel}>{t.profile.goalRow}</span>
          <Icon name="chevronRight" size={18} />
        </button>
      </section>

      <section className={styles.group} aria-label={t.profile.settings}>
        <h2 className={styles.groupTitle}>{t.profile.settings}</h2>
        <div className={styles.block}>
          <span className={styles.blockLabel}>{t.profile.theme}</span>
          <SegmentedControl
            ariaLabel={t.profile.theme}
            options={THEMES.map((v) => ({ value: v, label: t.profile.themes[v] }))}
            value={theme}
            onChange={(v) => set('theme', v)}
          />
        </div>
        <div className={styles.block}>
          <span className={styles.blockLabel}>{t.profile.sampleRate}</span>
          <SegmentedControl
            ariaLabel={t.profile.sampleRate}
            options={RATES.map((v) => ({ value: v, label: t.profile.rates[v] }))}
            value={sampleRate}
            onChange={(v) => set('sampleRate', v)}
          />
        </div>
        <div className={styles.block}>
          <Toggle label={t.profile.reminder} checked={reminder} onChange={(v) => set('reminder', v)} />
          <div className={styles.row}>
            <label className={styles.rowLabel} htmlFor="reminder-time">
              {t.profile.reminderTime}
            </label>
            <input
              id="reminder-time"
              type="time"
              className={styles.timeInput}
              value={reminderTime}
              disabled={!reminder}
              onChange={(e) => e.target.value && set('reminderTime', e.target.value)}
            />
          </div>
          <p className={styles.sample}>{t.profile.reminderSample}</p>
        </div>
      </section>

      <section className={styles.group} aria-label={t.profile.about}>
        <h2 className={styles.groupTitle}>{t.profile.about}</h2>
        <p className={styles.note}>{t.profile.aboutText}</p>
      </section>

      <PrototypeMenu />
      </div>
    </div>
  );
}
