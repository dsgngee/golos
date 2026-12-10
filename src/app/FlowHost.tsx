import { t } from '../content/ru';
import { useFlow, type Flow } from '../store/flow';
import { Icon } from '../ui/icons';
import styles from './FlowHost.module.css';

const label = (f: Flow) => t.flow.placeholder[f.kind];

/** Vollbild-Ablauf über Tabs und Dock. Vorerst Platzhalter, die Abläufe folgen in den Tasks 10–15. */
export function FlowHost() {
  const flow = useFlow((s) => s.flow);
  const close = useFlow((s) => s.close);
  if (!flow) return null;
  return (
    <div className={styles.host} data-testid="flow-host" role="dialog" aria-modal="true" aria-label={label(flow)}>
      <header className={styles.bar}>
        <button className={styles.close} aria-label={t.flow.close} onClick={close}>
          <Icon name="close" size={24} />
        </button>
        <h2 className={styles.title}>{label(flow)}</h2>
      </header>
    </div>
  );
}
