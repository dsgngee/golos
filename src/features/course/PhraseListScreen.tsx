import type { ReactNode } from 'react';
import { useNav } from '../../app/navigation';
import { t } from '../../content/ru';
import { phraseById } from '../../data/phrases';
import { NavBar } from '../../ui/NavBar';
import styles from './course.module.css';

interface Props {
  title: string;
  description?: string;
  phraseIds: string[];
  actions?: ReactNode;
}

/** Gemeinsames Gerüst für Szenario und Material: nur russische Phrasen (Prinzip 1), keine Hanzi, kein Pinyin. */
export function PhraseListScreen({ title, description, phraseIds, actions }: Props) {
  const pop = useNav((s) => s.pop);
  return (
    <div className={styles.screen}>
      <NavBar title={title} onBack={pop} />
      <div className={styles.body}>
        {description && <p className={styles.desc}>{description}</p>}
        <p className={styles.count}>{t.course.phrasesCount(phraseIds.length)}</p>
        {actions}
        <ul className={styles.phrases} aria-label={t.course.phrasesList}>
          {phraseIds.map((id) => (
            <li key={id} className={styles.phrase}>
              {phraseById(id).ru}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
