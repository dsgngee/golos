import { useNav } from '../../app/navigation';
import { t } from '../../content/ru';
import { scenarios } from '../../data/scenarios';
import { useFlow } from '../../store/flow';
import { useProto } from '../../store/proto';
import { Button } from '../../ui/Button';
import { EmptyState } from '../../ui/EmptyState';
import { NavBar } from '../../ui/NavBar';
import { ListenButton } from '../listen/ListenButton';
import styles from './course.module.css';
import { PhraseListScreen } from './PhraseListScreen';

export function ScenarioScreen({ params }: { params?: Record<string, string> }) {
  const offline = useProto((s) => s.offline);
  const open = useFlow((s) => s.open);
  const pop = useNav((s) => s.pop);
  const scenario = scenarios.find((s) => s.id === params?.id);

  if (!scenario) {
    return (
      <div className={styles.screen}>
        <NavBar onBack={pop} />
        <div className={styles.body}>
          <EmptyState title={t.course.notFoundTitle} body={t.course.notFoundBody} />
        </div>
      </div>
    );
  }

  if (scenario.phraseIds.length === 0) {
    return (
      <div className={styles.screen}>
        <NavBar title={scenario.title} onBack={pop} />
        <div className={styles.body}>
          <p className={styles.desc}>{scenario.description}</p>
          <EmptyState title={t.course.soon} body={t.course.soonBody} />
        </div>
      </div>
    );
  }

  const { dialogId } = scenario;
  return (
    <PhraseListScreen
      title={scenario.title}
      description={scenario.description}
      phraseIds={scenario.phraseIds}
      actions={
        <div className={styles.actions}>
          <Button onClick={() => open({ kind: 'session', source: { type: 'scenario', id: scenario.id } })}>{t.course.start}</Button>
          {dialogId && (
            <>
              <Button variant="outline" disabled={offline} aria-describedby={offline ? 'dialog-offline' : undefined} onClick={() => open({ kind: 'dialog', id: dialogId })}>
                {t.course.dialog}
              </Button>
              {offline && (
                <p id="dialog-offline" className={styles.note}>
                  {t.offline.short}
                </p>
              )}
            </>
          )}
          <ListenButton source={{ type: 'scenario', id: scenario.id }} />
        </div>
      }
    />
  );
}
