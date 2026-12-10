import { SCENARIOS, runScenario, scenarioLabels } from '../../app/scenarios';
import { t } from '../../content/ru';
import { VARIANTS, useProto, useVariant } from '../../store/proto';
import { SegmentedControl } from '../../ui/SegmentedControl';
import styles from './PrototypeMenu.module.css';

/** Nur im Prototyp: Zurücksetzen und Sprünge in Szenarien, damit jeder Ablauf wiederholbar ist. */
export function PrototypeMenu() {
  const map = useVariant('progressMap');
  const setVariant = useProto((s) => s.setVariant);
  return (
    <section className={styles.menu} aria-label={t.prototype.title}>
      <h2 className={styles.title}>{t.prototype.title}</h2>
      <p className={styles.note}>{t.prototype.note}</p>
      <div className={styles.buttons}>
        {SCENARIOS.map((id) => (
          <button key={id} className={styles.button} onClick={() => runScenario(id)}>
            {scenarioLabels[id]}
          </button>
        ))}
      </div>
      <div className={styles.variant}>
        <span className={styles.variantLabel}>{t.prototype.mapVariant}</span>
        <SegmentedControl
          ariaLabel={t.prototype.mapVariant}
          options={VARIANTS.progressMap.map((v) => ({ value: v, label: v }))}
          value={map}
          onChange={(v) => setVariant('progressMap', v)}
        />
      </div>
    </section>
  );
}
