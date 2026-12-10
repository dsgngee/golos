import { useEffect, useState } from 'react';
import { speak } from '../../audio/speech';
import { t } from '../../content/ru';
import { onboardingCloneText } from '../../data/onboarding';
import type { GoalId, HskLevel } from '../../data/types';
import { Button } from '../../ui/Button';
import { CloneTag } from '../../ui/CloneTag';
import { PlayButton } from '../../ui/PlayButton';
import styles from './onboarding.module.css';

export const CREATING_MS = 3000;

export const GOALS: GoalId[] = ['hsk', 'move', 'work', 'daily'];
export const LEVELS: HskLevel[] = [1, 2, 3];

interface NavProps {
  onNext(): void;
  onBack(): void;
}

export function WelcomeStep({ onNext }: { onNext(): void }) {
  return (
    <section className={styles.step}>
      <div className={styles.body}>
        <span className={styles.brand}>{t.onboarding.brand}</span>
        <h1 className={styles.hero}>{t.onboarding.hero}</h1>
        <p className={styles.lead}>{t.onboarding.lead}</p>
        <p className={styles.small}>{t.onboarding.honesty}</p>
      </div>
      <div className={styles.cta}>
        <Button onClick={onNext}>{t.onboarding.start}</Button>
      </div>
    </section>
  );
}

function Choice({ selected, onClick, children }: { selected: boolean; onClick(): void; children: string }) {
  return (
    <li>
      <button type="button" className={`${styles.choice} ${selected ? styles.chosen : ''}`} aria-pressed={selected} onClick={onClick}>
        {children}
      </button>
    </li>
  );
}

export function GoalStep({ goal, onPick, onNext, onBack }: NavProps & { goal: GoalId; onPick(g: GoalId): void }) {
  return (
    <section className={styles.step}>
      <div className={styles.body}>
        <h1 className={styles.title}>{t.onboarding.goalTitle}</h1>
        <p className={styles.lead}>{t.onboarding.goalLead}</p>
        <ul className={styles.list}>
          {GOALS.map((g) => (
            <Choice key={g} selected={g === goal} onClick={() => onPick(g)}>
              {t.onboarding.goals[g]}
            </Choice>
          ))}
        </ul>
      </div>
      <div className={styles.cta}>
        <Button onClick={onNext}>{t.onboarding.next}</Button>
        <Button variant="plain" onClick={onBack}>{t.common.back}</Button>
      </div>
    </section>
  );
}

export function LevelStep({ level, onPick, onNext, onBack }: NavProps & { level: HskLevel; onPick(l: HskLevel): void }) {
  return (
    <section className={styles.step}>
      <div className={styles.body}>
        <h1 className={styles.title}>{t.onboarding.levelTitle}</h1>
        <p className={styles.lead}>{t.onboarding.levelHint}</p>
        <ul className={styles.list}>
          {LEVELS.map((l) => (
            <Choice key={l} selected={l === level} onClick={() => onPick(l)}>
              {t.onboarding.levels[l]}
            </Choice>
          ))}
        </ul>
      </div>
      <div className={styles.cta}>
        <Button onClick={onNext}>{t.onboarding.next}</Button>
        <Button variant="plain" onClick={onBack}>{t.common.back}</Button>
      </div>
    </section>
  );
}

export function ConsentStep({ onAgree, onDecline, onLater, onBack }: { onAgree(): void; onDecline(): void; onLater(): void; onBack(): void }) {
  const [checked, setChecked] = useState(false);
  return (
    <section className={styles.step}>
      <div className={styles.body}>
        <h1 className={styles.title}>{t.onboarding.consentTitle}</h1>
        <ul className={styles.points}>
          {t.onboarding.consentPoints.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
        <label className={styles.check}>
          <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
          <span>{t.onboarding.consentCheck}</span>
        </label>
      </div>
      <div className={styles.cta}>
        <Button disabled={!checked} onClick={onAgree}>{t.onboarding.agree}</Button>
        <Button variant="outline" onClick={onDecline}>{t.onboarding.decline}</Button>
        <Button variant="plain" onClick={onLater}>{t.onboarding.later}</Button>
        <Button variant="plain" onClick={onBack}>{t.common.back}</Button>
      </div>
    </section>
  );
}

export function CreatingStep({ onDone }: { onDone(): void }) {
  useEffect(() => {
    const id = setTimeout(onDone, CREATING_MS);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <section className={styles.step}>
      <div className={styles.body} role="status">
        <span className={styles.spinner} aria-hidden="true" />
        <h1 className={styles.title}>{t.onboarding.creating}</h1>
        <p className={styles.lead}>{t.onboarding.creatingNote}</p>
      </div>
    </section>
  );
}

export function ReadyStep({ onDone }: { onDone(): void }) {
  const [playing, setPlaying] = useState(false);
  const play = () => {
    setPlaying(true);
    void speak(onboardingCloneText, { voice: 'clone', rate: 'normal' }).finally(() => setPlaying(false));
  };
  return (
    <section className={styles.step}>
      <div className={styles.body}>
        <h1 className={styles.title}>{t.onboarding.ready}</h1>
        <p className={styles.lead}>{t.onboarding.readyLead}</p>
        <div className={styles.playRow}>
          <PlayButton playing={playing} onToggle={play} />
          <CloneTag kind="clone" />
        </div>
      </div>
      <div className={styles.cta}>
        <Button onClick={onDone}>{t.onboarding.toLessons}</Button>
      </div>
    </section>
  );
}
