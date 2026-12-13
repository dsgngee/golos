import { useEffect, type ReactNode } from 'react';
import { useNav } from '../../app/navigation';
import { t } from '../../content/ru';
import { courses } from '../../data/courses';
import { phraseById } from '../../data/phrases';
import { diarySeed, hardSpots as listHardSpots } from '../../data/progress';
import { useClips } from '../../store/clips';
import { diaryEntries, diaryLookback } from '../progress/Diary';
import { formatDue } from '../../i18n/format';
import { diffDays, today, useClock } from '../../store/clock';
import { useFlow } from '../../store/flow';
import { useProto } from '../../store/proto';
import { isMissedDay, todayStatus, useStudy } from '../../store/study';
import { useUi } from '../../store/ui';
import { useSettings } from '../../store/settings';
import { useVoice } from '../../store/voice';
import { Button } from '../../ui/Button';
import { Icon, type IconName } from '../../ui/icons';
import { ProgressRing } from '../../ui/ProgressRing';
import { listenIds, listenMinutes } from '../listen/sources';
import styles from './TodayScreen.module.css';

export function TodayScreen() {
  // Die Uhr abonnieren, damit der Tag-Sprung den Screen neu zeichnet.
  useClock((s) => s.offsetDays);
  const study = useStudy();
  const clone = useVoice((s) => s.clone);
  const offline = useProto((s) => s.offline);
  const open = useFlow((s) => s.open);
  const rate = useSettings((s) => s.sampleRate);
  const clips = useClips((s) => s.clips);
  const seedCleared = useStudy((s) => s.diarySeedCleared);

  const day = today();
  const status = todayStatus(study, day, offline);
  const missed = isMissedDay(study, day);
  const lesson = courses[study.goal].lessons[study.lessonIndex];

  // Netz-Hinweis: einmal pro App-Sitzung.
  useEffect(() => {
    const ui = useUi.getState();
    if (offline && !ui.offlineNoticeShown) {
      useUi.setState({ offlineNoticeShown: true });
      ui.showBanner({ title: t.offline.banner });
    }
  }, [offline]);

  const startSession = (extra: boolean) => {
    useStudy.getState().startToday(extra);
    // Nie eine leere Sitzung öffnen.
    const q = useStudy.getState().session?.queue.length ?? 0;
    if (q === 0) return;
    open({ kind: 'session', source: extra ? { type: 'today', extra: true } : { type: 'today' } });
  };

  const goDiary = () => {
    useUi.getState().setProgressSegment('diary');
    useNav.getState().switchTab('progress');
  };
  const goCourse = () => {
    useNav.getState().switchTab('course');
    useNav.getState().push({ name: 'course.lessons' });
  };

  // Dieselbe Quelle wie die Karte, damit beide Screens dieselben Stellen nennen.
  const hard = listHardSpots();
  const lookback = diaryLookback(diaryEntries({ seed: diarySeed, seedCleared, clips, today: day }), day);
  // Dauer der passiven Wiederholung aus der tatsächlichen Auswahl des Tages (Spec 6.4).
  const listenHanzi = listenIds({ type: 'today' }).map((id) => phraseById(id).hanzi);
  const done = status.kind === 'done';
  const min = Math.round(Math.max(5, status.total) + 2);

  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <h1 className={styles.title}>{t.tabs.today}</h1>
        <button className={styles.settings} aria-label={t.today.settings} onClick={() => useNav.getState().push({ name: 'profile.home' })}>
          <Icon name="settings" size={24} />
        </button>
      </header>

      <section className={styles.card}>
        {done ? (
          <>
            <h2 className={styles.cardTitle}>{t.today.allDone}</h2>
            {status.nextDue && <p className={styles.meta}>{t.today.next(formatDue(diffDays(status.nextDue, day)))}</p>}
            {status.extraAvailable && (
              <Button variant="outline" className={styles.onCard} onClick={() => startSession(true)}>
                {t.today.extra}
              </Button>
            )}
          </>
        ) : (
          <>
            <div className={styles.cardTop}>
              <div className={styles.cardText}>
                <span className={styles.label}>{t.today.sessionLabel(min)}</span>
                <h2 className={styles.cardTitle}>{lesson?.title}</h2>
                <p className={styles.meta}>{missed ? t.today.welcomeBack : t.today.meta(status.newCount, status.reviewCount)}</p>
              </div>
              <ProgressRing done={status.done} total={status.total} tone="onInverse" />
            </div>
            <button className={styles.cta} onClick={() => startSession(false)}>
              {status.kind === 'inProgress' ? t.today.resume : t.today.start}
            </button>
          </>
        )}
      </section>

      <section aria-label={t.today.quickLinks} className={styles.list}>
        <QuickRow
          icon="headphones"
          title={t.listen.open}
          sub={listenHanzi.length > 0 ? t.today.listenSub(listenHanzi.length, listenMinutes(listenHanzi, rate)) : undefined}
          onClick={() => open({ kind: 'listen' })}
        />
        {hard.length > 0 && (
          <QuickRow
            icon="target"
            accent
            title={t.today.train}
            sub={t.today.trainSub(hard.map((s) => s.label))}
            onClick={() => open({ kind: 'session', source: { type: 'spots' } })}
          />
        )}
        {lookback && (
          <QuickRow
            icon="wave"
            title={t.today.diaryTitle(lookback.days)}
            sub={
              <>
                {t.today.diary} · <span className={styles.cjk}>{phraseById(lookback.phraseId).hanzi}</span>
              </>
            }
            onClick={goDiary}
          />
        )}
        <QuickRow
          icon="course"
          title={t.today.course}
          sub={`${courses[study.goal].title} · ${t.today.lessonOf(study.lessonIndex + 1, courses[study.goal].lessons.length)}`}
          onClick={goCourse}
        />
        {clone === 'none' && (
          <button className={styles.row} onClick={() => useVoice.getState().startRerecord()}>
            <span className={styles.rowLabel}>{t.today.createVoice}</span>
            <Icon name="chevronRight" size={18} />
          </button>
        )}
        {clone === 'creating' && (
          <div className={styles.row} role="status">
            <span className={styles.rowLabel}>{t.today.creatingVoice}</span>
          </div>
        )}
      </section>
    </div>
  );
}

/** Schnellzugriff: Icon-Kachel, Titel, Unterzeile, Pfeil (Variante A der Exploration). */
function QuickRow({ icon, title, sub, accent, onClick }: { icon: IconName; title: string; sub?: ReactNode; accent?: boolean; onClick(): void }) {
  return (
    <button className={styles.quick} onClick={onClick}>
      <span className={accent ? `${styles.quickIcon} ${styles.quickIconAccent}` : styles.quickIcon}>
        <Icon name={icon} size={22} />
      </span>
      <span className={styles.quickText}>
        <span className={styles.quickTitle}>{title}</span>
        {sub && <span className={styles.quickSub}>{sub}</span>}
      </span>
      <span className={styles.quickChevron}>
        <Icon name="chevronRight" size={18} />
      </span>
    </button>
  );
}
