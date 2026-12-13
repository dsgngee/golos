import { useNav } from '../../app/navigation';
import { t } from '../../content/ru';
import { courses } from '../../data/courses';
import { dialogs } from '../../data/dialogs';
import { scenarios } from '../../data/scenarios';
import { useFlow } from '../../store/flow';
import { allMaterials, useMaterials } from '../../store/materials';
import { useProto } from '../../store/proto';
import { useStudy } from '../../store/study';
import { Icon } from '../../ui/icons';
import styles from './course.module.css';

export function CourseHome() {
  const goal = useStudy((s) => s.goal);
  const lessonIndex = useStudy((s) => s.lessonIndex);
  const offline = useProto((s) => s.offline);
  // Abonnieren, damit neu hinzugefügte Materialien sofort erscheinen.
  useMaterials((s) => s.added);
  const open = useFlow((s) => s.open);
  const push = useNav((s) => s.push);

  const course = courses[goal];
  const materials = allMaterials();

  return (
    <div className={styles.page}>
      <header className={styles.titleBar}>
        <div className={styles.titleRow}>
          <h1 className={styles.titleXL}>{t.tabs.course}</h1>
          <button
            type="button"
            className={styles.addBtn}
            aria-label={t.course.addMaterial}
            disabled={offline}
            onClick={() => open({ kind: 'addMaterial' })}
            aria-describedby={offline ? 'add-offline' : undefined}
          >
            <Icon name="plus" size={26} />
          </button>
        </div>
        {offline && (
          <p id="add-offline" className={styles.addNote}>
            {t.offline.short}
          </p>
        )}
      </header>

      <section className={styles.group} aria-label={t.course.myCourse}>
        <h2 className={styles.heading}>{t.course.myCourse}</h2>
        <button className={styles.row} onClick={() => push({ name: 'course.lessons' })}>
          <span className={styles.rowMain}>
            <span className={styles.rowTitle}>{course.title}</span>
            <span className={styles.rowSub}>{t.course.lessonOf(lessonIndex + 1, course.lessons.length)}</span>
          </span>
          <Icon name="chevronRight" size={18} />
        </button>
      </section>

      <section className={styles.group} aria-label={t.course.scenarios}>
        <h2 className={styles.heading}>{t.course.scenarios}</h2>
        {scenarios.map((s) => (
          <button key={s.id} className={styles.row} onClick={() => push({ name: 'course.scenario', params: { id: s.id } })}>
            <span className={styles.rowMain}>
              <span className={styles.rowTitle}>{s.title}</span>
              <span className={styles.rowSub}>{s.phraseIds.length > 0 ? t.course.phrasesCount(s.phraseIds.length) : t.course.soon}</span>
            </span>
            <Icon name="chevronRight" size={18} />
          </button>
        ))}
      </section>

      <section className={styles.group} aria-label={t.course.dialogs}>
        <h2 className={styles.heading}>{t.course.dialogs}</h2>
        {dialogs.map((d) => (
          <button key={d.id} className={styles.row} disabled={offline} onClick={() => open({ kind: 'dialog', id: d.id })}>
            <span className={styles.rowMain}>
              <span className={styles.rowTitle}>{d.title}</span>
              <span className={styles.rowSub}>{offline ? `${t.course.dialog} · ${t.offline.short}` : t.course.dialog}</span>
            </span>
            {!offline && <Icon name="chevronRight" size={18} />}
          </button>
        ))}
      </section>

      <section className={styles.group} aria-label={t.course.materials}>
        <h2 className={styles.heading}>{t.course.materials}</h2>
        {materials.map((m) => (
          <button key={m.id} className={styles.row} onClick={() => push({ name: 'course.material', params: { id: m.id } })}>
            <span className={styles.rowMain}>
              <span className={styles.rowTitle}>{m.title}</span>
              <span className={styles.rowSub}>{t.course.phrasesCount(m.phraseIds.length)}</span>
            </span>
            <Icon name="chevronRight" size={18} />
          </button>
        ))}
      </section>
    </div>
  );
}
