import { useEffect, useRef } from 'react';
import { t } from '../content/ru';
import { AddMaterialFlow } from '../features/course/AddMaterialFlow';
import { DialogFlow } from '../features/dialog/DialogFlow';
import { ListenFlow } from '../features/listen/ListenFlow';
import { SpotFlow } from '../features/progress/SpotFlow';
import { SessionFlow } from '../features/session/SessionFlow';
import { useFlow, type Flow } from '../store/flow';
import { Icon } from '../ui/icons';
import styles from './FlowHost.module.css';

const label = (f: Flow) => t.flow.placeholder[f.kind];

/** Vollbild-Ablauf über Tabs und Dock. Die Sitzung ist echt, die übrigen Abläufe folgen in den Tasks 11–15. */
export function FlowHost() {
  const flow = useFlow((s) => s.flow);
  const close = useFlow((s) => s.close);
  const hostRef = useRef<HTMLDivElement>(null);
  const isOpen = flow !== null;

  // Fokus beim Öffnen in den Ablauf, beim Schließen zurück zum Auslöser.
  useEffect(() => {
    if (!isOpen) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    hostRef.current?.focus();
    return () => {
      if (opener && opener.isConnected) opener.focus();
    };
  }, [isOpen]);

  if (!flow) return null;
  return (
    <div ref={hostRef} tabIndex={-1} className={styles.host} data-testid="flow-host" role="dialog" aria-modal="true" aria-label={label(flow)}>
      {flow.kind === 'session' ? (
        <SessionFlow key={JSON.stringify(flow.source)} source={flow.source} />
      ) : flow.kind === 'listen' ? (
        <ListenFlow key={JSON.stringify(flow.source ?? null)} initial={flow.source} />
      ) : flow.kind === 'dialog' ? (
        <DialogFlow key={flow.id} id={flow.id} />
      ) : flow.kind === 'spot' ? (
        <SpotFlow key={flow.id} id={flow.id} />
      ) : flow.kind === 'addMaterial' ? (
        <AddMaterialFlow />
      ) : (
        <header className={styles.bar}>
          <button className={styles.close} aria-label={t.flow.close} onClick={close}>
            <Icon name="close" size={24} />
          </button>
          <h2 className={styles.title}>{label(flow)}</h2>
        </header>
      )}
    </div>
  );
}
