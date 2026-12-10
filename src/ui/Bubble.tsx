import type { ReactNode } from 'react';
import styles from './Bubble.module.css';

/** Dialogblase: Gesprächspartner grau, Klon invertiert, eigene Antwort umrandet. */
export function Bubble({ who, children }: { who: 'partner' | 'clone' | 'user'; children: ReactNode }) {
  return <div className={`${styles.bubble} ${styles[who]}`}>{children}</div>;
}
