import type { ReactNode } from 'react';
import type { Phrase } from '../data/types';
import { t } from '../content/ru';
import styles from './PhraseText.module.css';

interface Props {
  phrase: Pick<Phrase, 'hanzi' | 'syllables' | 'ru'>;
  reveal: { hanzi: boolean; pinyin: boolean; ru: boolean };
  highlight?: number;
  size: 'stage' | 'bubble' | 'row';
}

const Hidden = () => <span className={styles.hidden}>{t.session.revealLater}</span>;

/** Hanzi, Pinyin und Übersetzung einer Phrase; verdeckte Teile zeigen einen Platzhalter. */
export function PhraseText({ phrase, reveal, highlight, size }: Props) {
  const part = (shown: boolean, content: ReactNode) => (shown ? content : <Hidden />);
  return (
    <div className={`${styles.text} ${styles[size]}`}>
      <div className={styles.hanzi} lang="zh-Hans">
        {part(reveal.hanzi, phrase.hanzi)}
      </div>
      <div className={styles.pinyin}>
        {part(
          reveal.pinyin,
          // Jede Silbe ist ein unteilbarer Block, Umbruch gibt es nur zwischen den Silben.
          phrase.syllables.map((s, i) => (
            <span key={i} className={`${styles.syl} ${i === highlight ? styles.hl : ''}`}>
              {s.py}
            </span>
          )),
        )}
      </div>
      <div className={styles.ru}>{part(reveal.ru, phrase.ru)}</div>
    </div>
  );
}
