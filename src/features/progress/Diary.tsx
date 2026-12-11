import { t } from '../../content/ru';
import { diarySeed } from '../../data/progress';
import type { DiarySeed } from '../../data/types';
import { phraseById } from '../../data/phrases';
import { formatDayLabel, formatSince } from '../../i18n/format';
import { useClips, type Clip } from '../../store/clips';
import { addDays, diffDays, today as todayDay, todayDate } from '../../store/clock';
import { useStudy } from '../../store/study';
import { EmptyState } from '../../ui/EmptyState';
import { ClipPills } from './BeforeAfter';
import styles from './diary.module.css';

export interface DiaryItem {
  phraseId: string;
  first?: Clip;
  last?: Clip;
  firstDay: string;
  sample: boolean;
}

export interface DiaryGroup {
  day: string;
  items: DiaryItem[];
}

function known(id: string): boolean {
  try {
    phraseById(id);
    return true;
  } catch {
    return false;
  }
}

/** Tagebuch-Einträge nach Tag der letzten Aufnahme (neueste zuerst); echte Clips ersetzen den Seed derselben Phrase. */
export function diaryEntries(input: { seed: DiarySeed[]; seedCleared: boolean; clips: Clip[]; today: string }): DiaryGroup[] {
  const byPhrase = new Map<string, Clip[]>();
  for (const c of input.clips) {
    // Dialog-Aufnahmen und unbekannte Ids sind keine Phrasen.
    if (!known(c.phraseId)) continue;
    byPhrase.set(c.phraseId, [...(byPhrase.get(c.phraseId) ?? []), c]);
  }

  const rows: { item: DiaryItem; day: string; at: number }[] = [];
  for (const [phraseId, list] of byPhrase) {
    const sorted = [...list].sort((a, b) => a.at - b.at);
    const first = sorted[0];
    const last = sorted.length > 1 ? sorted[sorted.length - 1] : undefined;
    const end = sorted[sorted.length - 1];
    rows.push({ item: { phraseId, first, last, firstDay: first.day, sample: false }, day: end.day, at: end.at });
  }
  if (!input.seedCleared) {
    for (const s of input.seed) {
      if (byPhrase.has(s.phraseId) || !known(s.phraseId)) continue;
      rows.push({
        item: { phraseId: s.phraseId, firstDay: addDays(input.today, -s.daysAgoFirst), sample: true },
        day: addDays(input.today, -s.daysAgoLast),
        at: -s.daysAgoLast,
      });
    }
  }

  const groups = new Map<string, typeof rows>();
  for (const r of rows) groups.set(r.day, [...(groups.get(r.day) ?? []), r]);
  return [...groups.entries()]
    .sort(([a], [b]) => (a < b ? 1 : a > b ? -1 : 0))
    .map(([day, list]) => ({ day, items: list.sort((a, b) => b.at - a.at).map((r) => r.item) }));
}

/** Ab so vielen Tagen lohnt der Rückblick auf dem Heute-Screen; darunter gibt es keinen Anlass für die Zeile. */
export const LOOKBACK_MIN_DAYS = 3;

/** Älteste Aufnahme im Tagebuch als Anlass für die Rückblick-Zeile (t.today.diaryTitle); `null`, wenn sie zu jung ist. */
export function diaryLookback(groups: DiaryGroup[], today: string): { phraseId: string; days: number } | null {
  let oldest: DiaryItem | undefined;
  for (const g of groups) for (const it of g.items) if (!oldest || it.firstDay < oldest.firstDay) oldest = it;
  if (!oldest) return null;
  const days = diffDays(today, oldest.firstDay);
  return days >= LOOKBACK_MIN_DAYS ? { phraseId: oldest.phraseId, days } : null;
}

/** Audio-Tagebuch: pro Phrase die erste und die letzte eigene Aufnahme. */
export function Diary() {
  const clips = useClips((s) => s.clips);
  const seedCleared = useStudy((s) => s.diarySeedCleared);
  const groups = diaryEntries({ seed: diarySeed, seedCleared, clips, today: todayDay() });

  if (groups.length === 0) return <EmptyState title={t.diary.emptyTitle} body={t.diary.emptyBody} />;

  return (
    <div className={styles.diary}>
      {groups.map((g) => (
        <section key={g.day} className={styles.group}>
          <h2 className={styles.day}>{formatDayLabel(g.day, todayDate())}</h2>
          <ul className={styles.list}>
            {g.items.map((i) => {
              const p = phraseById(i.phraseId);
              return (
                <li key={i.phraseId} className={styles.row}>
                  <div className={styles.text}>
                    <span lang="zh-CN" className={styles.hanzi}>
                      {p.hanzi}
                    </span>
                    <span className={styles.ru}>{p.ru}</span>
                    <span className={styles.since}>{formatSince(i.firstDay, todayDate())}</span>
                  </div>
                  <ClipPills
                    sample={i.sample}
                    pills={[
                      { key: 'first', text: t.diary.first, label: t.diary.playFirst(p.hanzi, p.ru), clip: i.first },
                      ...(i.sample || i.last ? [{ key: 'last', text: t.diary.last, label: t.diary.playLast(p.hanzi, p.ru), clip: i.last }] : []),
                    ]}
                  />
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
