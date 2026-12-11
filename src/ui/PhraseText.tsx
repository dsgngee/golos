import type { ReactNode } from 'react';
import type { Phrase } from '../data/types';
import { t } from '../content/ru';
import styles from './PhraseText.module.css';

type Part = 'hanzi' | 'pinyin' | 'ru';

interface Props {
  phrase: Pick<Phrase, 'hanzi' | 'syllables' | 'ru'>;
  reveal: Record<Part, boolean>;
  highlight?: number;
  size: 'stage' | 'bubble' | 'row';
  /** Ohne Übersetzung, z. B. wenn das russische Stichwort schon darüber steht (Wiederholung). */
  showRu?: boolean;
}

/**
 * Hanzi, Pinyin und Übersetzung einer Phrase. Verdeckte Teile stehen unscharf an ihrem Platz (nicht lesbar, für
 * Screenreader verborgen), darunter einmal eine Zeile, was nach dem Versuch erscheint. So springt beim Aufdecken nichts.
 */
export function PhraseText({ phrase, reveal, highlight, size, showRu = true }: Props) {
  const parts: Part[] = showRu ? ['hanzi', 'pinyin', 'ru'] : ['hanzi', 'pinyin'];
  const veiled = parts.filter((p) => !reveal[p]);
  // Eigener Schlüssel je Zustand: Beim Aufdecken wird der Teil neu eingesetzt und blendet ein.
  const part = (p: Part, className: string, content: ReactNode, lang?: string) =>
    reveal[p] ? (
      <div key={`${p}-shown`} className={`${className} ${size === 'stage' ? styles.appear : ''}`} lang={lang}>
        {content}
      </div>
    ) : (
      <div key={`${p}-veiled`} className={`${className} ${styles.veiled}`} lang={lang} aria-hidden="true" data-veiled="">
        {content}
      </div>
    );
  return (
    <div className={`${styles.text} ${styles[size]}`}>
      {part('hanzi', styles.hanzi, phrase.hanzi, 'zh-Hans')}
      {part(
        'pinyin',
        styles.pinyin,
        // Jede Silbe ist ein unteilbarer Block, Umbruch gibt es nur zwischen den Silben.
        phrase.syllables.map((s, i) => (
          <span key={i} className={`${styles.syl} ${i === highlight ? styles.hl : ''}`}>
            {s.py}
          </span>
        )),
      )}
      {showRu && part('ru', styles.ru, phrase.ru)}
      {veiled.length > 0 && <p className={styles.veiledNote}>{t.session.veiled(veiled)}</p>}
    </div>
  );
}
