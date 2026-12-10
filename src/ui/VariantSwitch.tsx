import { t } from '../content/ru';
import { VARIANTS, useProto, useVariant, type VariantKey } from '../store/proto';
import styles from './VariantSwitch.module.css';

/** Dezenter Prototyp-Schalter: nur im Prototyp vorhanden, gestrichelt in muted. */
export function VariantSwitch({ variantKey }: { variantKey: VariantKey }) {
  const current = useVariant(variantKey);
  const setVariant = useProto((s) => s.setVariant);
  return (
    <div className={styles.group} role="radiogroup" aria-label={t.prototype.variant}>
      <span className={styles.label} aria-hidden="true">
        {t.trainer.variantSwitch}
      </span>
      {VARIANTS[variantKey].map((v) => {
        const checked = v === current;
        return (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={v}
            className={styles.option}
            onClick={() => setVariant(variantKey, v)}
          >
            <span className={`${styles.face} ${checked ? styles.checked : ''}`}>{v}</span>
          </button>
        );
      })}
    </div>
  );
}
