import { useNav } from '../../app/navigation';
import { t } from '../../content/ru';
import { courses } from '../../data/courses';
import { dialogs } from '../../data/dialogs';
import { scenarios } from '../../data/scenarios';
import type { Scenario } from '../../data/types';
import { useFlow } from '../../store/flow';
import { allMaterials, useMaterials } from '../../store/materials';
import { useProto } from '../../store/proto';
import { useStudy } from '../../store/study';
import { Icon } from '../../ui/icons';
import styles from './course.module.css';

const CIRCUMFERENCE = 2 * Math.PI * 10;

/** Fortschrittsring links an der Zeile: leer gestrichelt, voll mit Haken, sonst Bogen. */
function Ring({ done, total }: { done: number; total: number }) {
  if (total === 0) {
    return (
      <svg className={styles.ring} viewBox="0 0 26 26" aria-hidden="true">
        <circle className={styles.ringSoon} cx="13" cy="13" r="10" />
      </svg>
    );
  }
  if (done >= total) {
    return (
      <svg className={styles.ring} viewBox="0 0 26 26" aria-hidden="true">
        <circle className={styles.ringFull} cx="13" cy="13" r="11.25" />
        <path className={styles.ringCheck} d="M8.5 13.3l3 3 6-6.3" />
      </svg>
    );
  }
  const arc = (CIRCUMFERENCE * done) / total;
  return (
    <svg className={styles.ring} viewBox="0 0 26 26" aria-hidden="true">
      <circle className={styles.ringTrack} cx="13" cy="13" r="10" />
      {done > 0 && (
        <circle
          className={styles.ringArc}
          cx="13"
          cy="13"
          r="10"
          strokeDasharray={`${arc} ${CIRCUMFERENCE}`}
          transform="rotate(-90 13 13)"
        />
      )}
    </svg>
  );
}

/** Gelernt/gesamt rechts in Mono; Screenreader hören den ausgeschriebenen Text t.course.learnedOf. */
function Fraction({ done, total }: { done: number; total: number }) {
  return (
    <>
      <span className={styles.fraction} aria-hidden="true">
        {done}/{total}
      </span>
      <span className={styles.srOnly}>{t.course.learnedOf(done, total)}</span>
    </>
  );
}

/** Anzahl hinter der Abschnittsüberschrift; das Leerzeichen steht außerhalb des Spans, sonst verschluckt es der zugängliche Name. */
function Count({ n }: { n: number }) {
  return (
    <>
      {' '}
      <span className={styles.headingCount}>· {n}</span>
    </>
  );
}

export function CourseHome() {
  const goal = useStudy((s) => s.goal);
  const lessonIndex = useStudy((s) => s.lessonIndex);
  const learned = useStudy((s) => s.learned);
  const offline = useProto((s) => s.offline);
  // Abonnieren, damit neu hinzugefügte Materialien sofort erscheinen.
  useMaterials((s) => s.added);
  const open = useFlow((s) => s.open);
  const push = useNav((s) => s.push);

  const course = courses[goal];
  const materials = allMaterials();
  const learnedSet = new Set(learned);
  const doneOf = (ids: string[]) => ids.filter((id) => learnedSet.has(id)).length;
  const situations = scenarios.filter((s) => !s.level);
  const levels = scenarios.filter((s) => s.level);
  const lesson = course.lessons[lessonIndex];
  const coursePct = `${(lessonIndex / course.lessons.length) * 100}%`;

  const scenarioRow = (s: Scenario) =>
    s.phraseIds.length > 0 ? (
      <button key={s.id} className={styles.row} onClick={() => push({ name: 'course.scenario', params: { id: s.id } })}>
        <Ring done={doneOf(s.phraseIds)} total={s.phraseIds.length} />
        <span className={styles.rowMain}>
          <span className={styles.rowTitle}>{s.title}</span>
          <span className={styles.rowSub}>{t.course.phrasesCount(s.phraseIds.length)}</span>
        </span>
        <Fraction done={doneOf(s.phraseIds)} total={s.phraseIds.length} />
        <Icon name="chevronRight" size={18} />
      </button>
    ) : (
      // Noch ohne Phrasen: kein Pfeil, nicht antippbar, nur ein Etikett.
      <div key={s.id} className={styles.soonRow}>
        <Ring done={0} total={0} />
        <span className={styles.soonTitle}>{s.title}</span>
        <span className={styles.soonTag}>{t.course.soonTag}</span>
      </div>
    );

  return (
    <div className={styles.page}>
      <header className={styles.titleBar}>
        <div className={styles.titleRow}>
          <h1 className={styles.titleXL}>{t.tabs.course}</h1>
          <button
            type="button"
            className={styles.addBtn}
            aria-label={t.course.addOwn}
            disabled={offline}
            onClick={() => open({ kind: 'addMaterial' })}
            aria-describedby={offline ? 'add-offline' : undefined}
          >
            <Icon name="plus" size={18} />
            {t.course.ownText}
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
        <button className={styles.courseRow} onClick={() => push({ name: 'course.lessons' })}>
          <span className={styles.rowMain}>
            <span className={styles.courseTitle}>{course.title}</span>
            <span className={styles.rowSub}>
              <span>{t.course.lessonOf(lessonIndex + 1, course.lessons.length)}</span>
              {lesson && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className={styles.current}>{lesson.title}</span>
                </>
              )}
            </span>
            <span className={styles.courseTrack} aria-hidden="true">
              <span className={styles.courseFill} style={{ width: coursePct }} />
              <span className={styles.courseDot} style={{ left: coursePct }} />
            </span>
          </span>
          <Icon name="chevronRight" size={18} />
        </button>
      </section>

      <section className={styles.group} aria-label={t.course.scenarios}>
        <h2 className={styles.heading}>
          {t.course.scenarios}
          <Count n={situations.length} />
        </h2>
        {situations.map(scenarioRow)}
      </section>

      <section className={styles.group} aria-label={t.course.levels}>
        <h2 className={styles.heading}>
          {t.course.levels}
          <Count n={levels.length} />
        </h2>
        {levels.map(scenarioRow)}
      </section>

      <section className={styles.group} aria-label={t.course.dialogs}>
        <h2 className={styles.heading}>{t.course.dialogs}</h2>
        {dialogs.map((d) => (
          <button key={d.id} className={styles.row} disabled={offline} onClick={() => open({ kind: 'dialog', id: d.id })}>
            <span className={styles.rowIcon} aria-hidden="true">
              <Icon name="chat" size={22} />
            </span>
            <span className={styles.rowMain}>
              <span className={styles.rowTitle}>{d.title}</span>
              <span className={styles.rowSub}>{offline ? `${t.course.dialog} · ${t.offline.short}` : t.course.dialog}</span>
            </span>
            {!offline && <Icon name="chevronRight" size={18} />}
          </button>
        ))}
      </section>

      <section className={styles.group} aria-label={t.course.materials}>
        <h2 className={styles.heading}>
          {t.course.materials}
          <Count n={materials.length} />
        </h2>
        {materials.map((m) => (
          <button key={m.id} className={styles.row} onClick={() => push({ name: 'course.material', params: { id: m.id } })}>
            <Ring done={doneOf(m.phraseIds)} total={m.phraseIds.length} />
            <span className={styles.rowMain}>
              <span className={styles.rowTitle}>{m.title}</span>
              <span className={styles.rowSub}>{t.course.phrasesCount(m.phraseIds.length)}</span>
            </span>
            {m.phraseIds.length > 0 && <Fraction done={doneOf(m.phraseIds)} total={m.phraseIds.length} />}
            <Icon name="chevronRight" size={18} />
          </button>
        ))}
      </section>
    </div>
  );
}
