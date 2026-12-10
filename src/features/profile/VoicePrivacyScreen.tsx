import { useState } from 'react';
import { useNav } from '../../app/navigation';
import { speak } from '../../audio/speech';
import { t } from '../../content/ru';
import { onboardingCloneText } from '../../data/onboarding';
import { formatDay } from '../../i18n/format';
import { useClips } from '../../store/clips';
import { todayDate } from '../../store/clock';
import { useSettings } from '../../store/settings';
import { useStudy } from '../../store/study';
import { useVoice } from '../../store/voice';
import { ActionSheet } from '../../ui/ActionSheet';
import { Button } from '../../ui/Button';
import { CloneTag } from '../../ui/CloneTag';
import { Icon } from '../../ui/icons';
import { NavBar } from '../../ui/NavBar';
import styles from './ProfileScreen.module.css';

type Confirm = 'clips' | 'voice' | null;

export function VoicePrivacyScreen() {
  const pop = useNav((s) => s.pop);
  const clone = useVoice((s) => s.clone);
  const createdAt = useVoice((s) => s.createdAt);
  const sampleRate = useSettings((s) => s.sampleRate);
  const [confirm, setConfirm] = useState<Confirm>(null);

  const listen = () => void speak(onboardingCloneText, { voice: 'clone', rate: sampleRate });

  return (
    <div className={styles.screen}>
      <NavBar title={t.profile.voiceTitle} onBack={pop} />
      <div className={styles.body}>
        <section className={styles.statusCard} aria-label={t.profile.voiceRow}>
          <p className={styles.statusLine}>
            {t.voice.statusLead}: {t.voice.status[clone]}
          </p>
          {clone === 'ready' && createdAt && (
            <p className={styles.rowSub}>{t.voice.created(formatDay(new Date(createdAt), todayDate()))}</p>
          )}
          {clone === 'ready' && (
            <div className={styles.listenLine}>
              <Button variant="outline" onClick={listen}>
                <Icon name="play" size={16} /> {t.profile.listenClone}
              </Button>
              <CloneTag kind="clone" />
            </div>
          )}
        </section>

        <div className={styles.group}>
          <button className={styles.row} onClick={() => useVoice.getState().startRerecord()}>
            <span className={styles.rowLabel}>{t.profile.rerecord}</span>
            <Icon name="chevronRight" size={18} />
          </button>
        </div>

        <p className={styles.note}>{t.profile.watermark}</p>

        <div className={styles.group}>
          <button className={`${styles.row} ${styles.destructive}`} onClick={() => setConfirm('clips')}>
            {t.profile.deleteClips}
          </button>
          <button className={`${styles.row} ${styles.destructive}`} onClick={() => setConfirm('voice')}>
            {t.profile.deleteVoice}
          </button>
        </div>
      </div>

      <ActionSheet
        open={confirm === 'clips'}
        onClose={() => setConfirm(null)}
        title={t.profile.deleteClipsTitle}
        message={t.profile.deleteClipsMessage}
        actions={[
          {
            label: t.profile.deleteClips,
            destructive: true,
            onSelect: () => {
              useClips.getState().clearAll();
              useStudy.getState().clearDiarySeed();
            },
          },
        ]}
      />
      <ActionSheet
        open={confirm === 'voice'}
        onClose={() => setConfirm(null)}
        title={t.profile.deleteVoiceTitle}
        message={t.profile.deleteVoiceMessage}
        actions={[{ label: t.profile.deleteVoice, destructive: true, onSelect: () => useVoice.getState().deleteVoice() }]}
      />
    </div>
  );
}
