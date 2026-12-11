import { useState } from 'react';
import { useNav } from '../../app/navigation';
import { t } from '../../content/ru';
import { courses } from '../../data/courses';
import { useFlow } from '../../store/flow';
import { useStudy } from '../../store/study';
import { Icon } from '../../ui/icons';
import { NavBar } from '../../ui/NavBar';
import styles from './course.module.css';

type Status = 'done' | 'current' | 'locked';

export function LessonsScreen() {
  const goal = useStudy((s) => s.goal);
  const lessonIndex = useStudy((s) => s.lessonIndex);
  const open = useFlow((s) => s.open);
  const pop = useNav((s) => s.pop);
  const [hint, setHint] = useState(false);
  const course = courses[goal];

  return (
    <div className={styles.screen}>
      <NavBar title={t.course.lessonsTitle} onBack={pop} />
      <div className={styles.body}>
        <h2 className={styles.titleL}>{course.title}</h2>
        <div className={styles.group}>
          {course.lessons.map((lesson, i) => {
            const status: Status = i < lessonIndex ? 'done' : i === lessonIndex ? 'current' : 'locked';
            const canStart = status !== 'locked' && lesson.phraseIds.length > 0;
            return (
              <div key={i} className={`${styles.lessonRow} ${status === 'locked' ? styles.locked : ''}`} data-testid="lesson-row" data-status={status}>
                <button className={styles.lessonMain} data-main onClick={() => (status === 'locked' ? setHint(true) : setHint(false))}>
                  <span className={styles.lessonNum}>{i + 1}</span>
                  <span className={styles.rowMain}>
                    <span className={styles.rowTitle}>{lesson.title}</span>
                    <span className={`${styles.rowSub} ${status === 'current' ? styles.current : ''}`}>
                      {status === 'done' && <Icon name="check" size={14} />}
                      {t.course.status[status]}
                    </span>
                  </span>
                </button>
                {canStart && (
                  <button
                    className={styles.listenLesson}
                    data-listen
                    aria-label={t.listen.openLessonOf(lesson.title)}
                    onClick={() => open({ kind: 'listen', source: { type: 'lesson', index: i } })}
                  >
                    <Icon name="headphones" size={20} />
                  </button>
                )}
                {canStart && (
                  <button
                    className={styles.startLesson}
                    data-start
                    aria-label={t.course.startLessonOf(lesson.title)}
                    onClick={() => open({ kind: 'session', source: { type: 'lesson', index: i } })}
                  >
                    {t.course.startLesson}
                  </button>
                )}
              </div>
            );
          })}
        </div>
        {hint && (
          <p className={styles.hint} role="status">
            {t.course.locked}
          </p>
        )}
      </div>
    </div>
  );
}
