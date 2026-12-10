import { t } from '../../content/ru';
import { readinessByLevel } from '../../data/progress';
import { useVariant } from '../../store/proto';
import { useStudy } from '../../store/study';
import { useUi } from '../../store/ui';
import { SegmentedControl } from '../../ui/SegmentedControl';
import { VariantSwitch } from '../../ui/VariantSwitch';
import { PronunciationMap } from './PronunciationMap';
import styles from './progress.module.css';

type Segment = 'map' | 'diary';

export function ProgressScreen() {
  const level = useStudy((s) => s.level);
  const segment = useUi((s) => s.progressSegment);
  const setSegment = useUi((s) => s.setProgressSegment);
  const variant = useVariant('progressMap');
  const pct = readinessByLevel[level];
  const v = variant === 'A' || variant === 'B' ? variant : 'C';

  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <h1 className={styles.title}>{t.progress.title}</h1>
        {segment === 'map' && <VariantSwitch variantKey="progressMap" />}
      </header>

      <section className={styles.readiness}>
        <div className={styles.readinessHead}>
          <span>{t.progress.readiness(level)}</span>
          <span className={styles.pct}>{t.progress.readinessValue(pct)}</span>
        </div>
        <div className={styles.line} role="img" aria-label={t.progress.readinessLabel(level, pct)}>
          <span className={styles.fill} style={{ width: `${pct}%` }} />
          <span className={styles.dot} style={{ left: `${pct}%` }} />
        </div>
      </section>

      <SegmentedControl<Segment>
        ariaLabel={t.progress.segments}
        value={segment}
        onChange={setSegment}
        options={[
          { value: 'map', label: t.progress.map },
          { value: 'diary', label: t.progress.diary },
        ]}
      />

      {segment === 'map' ? <PronunciationMap variant={v} /> : <p className={styles.placeholder}>{t.progress.diaryPlaceholder}</p>}
    </div>
  );
}
