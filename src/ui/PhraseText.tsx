import type { ReactNode } from 'react';
import type { Phrase } from '../data/types';
import { t } from '../content/ru';
import { isCjk } from '../i18n/pinyin';
import styles from './PhraseText.module.css';

type Part = 'hanzi' | 'pinyin' | 'ru';

interface Props {
  phrase: Pick<Phrase, 'hanzi' | 'syllables' | 'ru'>;
  reveal: Record<Part, boolean>;
  highlight?: number;
  /** listen = passive Wiederholung: zentriert, große Hanzi auf dunkler Fläche. */
  size: 'stage' | 'bubble' | 'row' | 'listen';
  /** Ohne Übersetzung. */
  showRu?: boolean;
  /**
   * Übersetzung als erste Zeile und als Satz gesetzt (Karte der Sitzung): Sie ist in der Wiederholung die Aufgabe und
   * wird zuerst gelesen, darunter erscheinen Hanzi und Pinyin.
   */
  ruFirst?: boolean;
  /** Zeile `t.session.veiled` unter verdeckten Teilen. Die Sitzung setzt sie selbst unter die Karte. */
  veiledNote?: boolean;
}

/** Hanzi mit markiertem Zeichen: Die n-te Silbe ist das n-te Schriftzeichen, Satzzeichen zählen nicht mit. */
function markHanzi(hanzi: string, syllable: number): ReactNode {
  let n = -1;
  return [...hanzi].map((ch, i) => {
    if (isCjk(ch)) n++;
    return isCjk(ch) && n === syllable ? (
      <span key={i} className={styles.hl}>
        {ch}
      </span>
    ) : (
      ch
    );
  });
}

/**
 * Hanzi, Pinyin und Übersetzung einer Phrase. Verdeckte Teile stehen unscharf an ihrem Platz (nicht lesbar, für
 * Screenreader verborgen). Beim Aufdecken bleibt jedes Element stehen und wird nur scharf, so springt nichts.
 */
export function PhraseText({ phrase, reveal, highlight, size, showRu = true, ruFirst = false, veiledNote = true }: Props) {
  const parts: Part[] = showRu ? (ruFirst ? ['ru', 'hanzi', 'pinyin'] : ['hanzi', 'pinyin', 'ru']) : ['hanzi', 'pinyin'];
  const veiled = parts.filter((p) => !reveal[p]);
  const part = (p: Part, className: string, content: ReactNode, lang?: string) => {
    const hidden = !reveal[p];
    return (
      <div
        key={p}
        className={`${className} ${styles.part} ${hidden ? styles.veiled : ''}`}
        lang={lang}
        aria-hidden={hidden || undefined}
        data-veiled={hidden ? '' : undefined}
      >
        {content}
      </div>
    );
  };
  const render: Record<Part, () => ReactNode> = {
    hanzi: () => part('hanzi', styles.hanzi, highlight === undefined ? phrase.hanzi : markHanzi(phrase.hanzi, highlight), 'zh-Hans'),
    // Jede Silbe ist ein unteilbarer Block, Umbruch gibt es nur zwischen den Silben.
    pinyin: () =>
      part(
        'pinyin',
        styles.pinyin,
        phrase.syllables.map((s, i) => (
          <span key={i} className={`${styles.syl} ${i === highlight ? styles.hl : ''}`}>
            {s.py}
          </span>
        )),
      ),
    ru: () => part('ru', `${styles.ru} ${ruFirst ? styles.ruLead : ''}`, phrase.ru),
  };
  return (
    <div className={`${styles.text} ${styles[size]}`}>
      {parts.map((p) => render[p]())}
      {veiledNote && veiled.length > 0 && <p className={styles.veiledNote}>{t.session.veiled(veiled)}</p>}
    </div>
  );
}
