import { useNav } from '../../app/navigation';
import { t } from '../../content/ru';
import { useFlow } from '../../store/flow';
import { allMaterials, useMaterials } from '../../store/materials';
import { Button } from '../../ui/Button';
import { EmptyState } from '../../ui/EmptyState';
import { NavBar } from '../../ui/NavBar';
import { ListenButton } from '../listen/ListenButton';
import styles from './course.module.css';
import { PhraseListScreen } from './PhraseListScreen';

export function MaterialScreen({ params }: { params?: Record<string, string> }) {
  useMaterials((s) => s.added);
  const open = useFlow((s) => s.open);
  const pop = useNav((s) => s.pop);
  const material = allMaterials().find((m) => m.id === params?.id);

  if (!material) {
    return (
      <div className={styles.screen}>
        <NavBar onBack={pop} />
        <div className={styles.body}>
          <EmptyState title={t.course.notFoundTitle} body={t.course.notFoundBody} />
        </div>
      </div>
    );
  }

  return (
    <PhraseListScreen
      title={material.title}
      phraseIds={material.phraseIds}
      actions={
        material.phraseIds.length > 0 && (
          <div className={styles.actions}>
            <Button onClick={() => open({ kind: 'session', source: { type: 'material', id: material.id } })}>{t.course.start}</Button>
            <ListenButton source={{ type: 'material', id: material.id }} />
          </div>
        )
      }
    />
  );
}
