import { playClip } from '../../audio/playClip';
import { t } from '../../content/ru';
import { phraseById } from '../../data/phrases';
import { formatDue } from '../../i18n/format';
import { useClips } from '../../store/clips';
import { diffDays, today } from '../../store/clock';
import { useStudy } from '../../store/study';
import { Button } from '../../ui/Button';
import { Icon } from '../../ui/icons';
import { PhraseText } from '../../ui/PhraseText';
import type { QueueItem } from './schedule';
import type { ItemResult } from './sessionItem';
import styles from './session.module.css';

interface Props {
  queue: QueueItem[];
  results: ItemResult[];
  startedAt: number;
  onDone(): void;
}

/** Schwierigste Stelle: erster Versuch 'work', die meisten Korrekturversuche. */
export function hardestOf(results: ItemResult[]): ItemResult | undefined {
  return results.filter((r) => r.firstGrade === 'work').sort((a, b) => b.correctionTries - a.correctionTries)[0];
}

/** Plan nach Abstand bis zur nächsten Wiederholung, aufsteigend. */
function planGroups(queue: QueueItem[], review: Record<string, { due: string }>): { label: string; n: number }[] {
  const day = today();
  const counts = new Map<number, number>();
  for (const q of queue) {
    const r = review[q.phraseId];
    if (!r) continue;
    const d = Math.max(0, diffDays(r.due, day));
    counts.set(d, (counts.get(d) ?? 0) + 1);
  }
  return [...counts.entries()].sort(([a], [b]) => a - b).map(([d, n]) => ({ label: formatDue(d), n }));
}

/** Abschluss: Meta, schwierigste Stelle mit vorher/nachher, Plan. Keine Serien, keine Punkte. */
export function SessionSummary({ queue, results, startedAt, onDone }: Props) {
  const review = useStudy((s) => s.review);
  const clips = useClips((s) => s.clips);
  const min = Math.max(1, Math.round((Date.now() - startedAt) / 60000));
  const hardest = hardestOf(results);
  const clipUrl = (id?: string) => (id ? clips.find((c) => c.id === id)?.url : undefined);
  const before = clipUrl(hardest?.clipIds[0]);
  const after = hardest && hardest.clipIds.length > 1 ? clipUrl(hardest.clipIds[hardest.clipIds.length - 1]) : undefined;
  const phrase = hardest ? phraseById(hardest.phraseId) : undefined;
  const plan = planGroups(queue, review);

  return (
    <div className={styles.summary}>
      <div className={styles.summaryBody}>
        <h2 className={styles.summaryTitle}>{t.summary.title}</h2>
        <p className={styles.monoMuted}>{t.summary.meta(queue.length, min)}</p>

        {hardest && phrase && (
          <section className={styles.panel} aria-label={t.summary.hardest}>
            <span className={styles.labelAccent}>{t.summary.hardest}</span>
            <PhraseText phrase={phrase} reveal={{ hanzi: true, pinyin: true, ru: true }} highlight={phrase.attempts?.[0].focus?.syllable} size="row" />
            <div className={styles.pairRow}>
              <button type="button" className={styles.pill} disabled={!before} onClick={() => before && void playClip(before)}>
                <Icon name="play" size={14} />
                {t.summary.before}
              </button>
              <button type="button" className={styles.pill} disabled={!after} onClick={() => after && void playClip(after)}>
                <Icon name="play" size={14} />
                {t.summary.after}
              </button>
            </div>
          </section>
        )}

        {plan.length > 0 && (
          <section className={styles.plan} aria-label={t.summary.plan}>
            <h3 className={styles.monoMuted}>{t.summary.plan}</h3>
            <ul className={styles.planList}>
              {plan.map((g) => (
                <li key={g.label}>{t.summary.planRow(g.label, g.n)}</li>
              ))}
            </ul>
          </section>
        )}
      </div>
      <div className={styles.summaryCta}>
        <Button onClick={onDone}>{t.summary.done}</Button>
      </div>
    </div>
  );
}
