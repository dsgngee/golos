import { today, todayDate } from '../../store/clock';
import { useStudy } from '../../store/study';
import { useVoice, type OnboardingStep } from '../../store/voice';
import { StepBar } from '../../ui/StepBar';
import styles from './onboarding.module.css';
import { ConsentStep, CreatingStep, GoalStep, LevelStep, ReadyStep, WelcomeStep } from './steps';
import { VoiceRecordStep } from './VoiceRecordStep';

const ORDER: OnboardingStep[] = ['welcome', 'goal', 'level', 'consent', 'record', 'creating', 'ready'];

/** Beendet das Onboarding; der erfahrene Zustand wird nur gesät, wenn noch nichts gelernt ist. */
function complete() {
  const study = useStudy.getState();
  if (study.learned.length === 0) study.seedExperienced(today(), study.goal, study.level);
  useVoice.getState().completeOnboarding();
}

export function OnboardingFlow() {
  const step = useVoice((s) => s.step);
  const rerecord = useVoice((s) => s.rerecord);
  const goal = useStudy((s) => s.goal);
  const level = useStudy((s) => s.level);
  const voice = useVoice.getState();
  const go = (s: OnboardingStep) => voice.setStep(s);

  const startCreating = () => {
    voice.startCreating();
    go('creating');
  };
  const finishCreating = () => {
    const wasRerecord = useVoice.getState().rerecord;
    useVoice.getState().finishCreating(todayDate());
    // Beim Neuaufnehmen geht es ohne «ready» zurück in die App.
    if (!wasRerecord) go('ready');
  };

  let body;
  switch (step) {
    case 'welcome':
      body = <WelcomeStep onNext={() => go('goal')} />;
      break;
    case 'goal':
      body = <GoalStep goal={goal} onPick={(g) => useStudy.getState().setGoal(g)} onNext={() => go('level')} onBack={() => go('welcome')} />;
      break;
    case 'level':
      body = <LevelStep level={level} onPick={(l) => useStudy.getState().setLevel(l)} onNext={() => go('consent')} onBack={() => go('goal')} />;
      break;
    case 'consent':
      body = (
        <ConsentStep
          onAgree={() => {
            voice.giveConsent();
            go('record');
          }}
          onDecline={rerecord ? voice.cancelRerecord : complete}
          onLater={rerecord ? voice.cancelRerecord : complete}
          onBack={() => (rerecord ? voice.cancelRerecord() : go('level'))}
        />
      );
      break;
    case 'record':
      body = <VoiceRecordStep onDone={startCreating} onBack={() => (rerecord ? voice.cancelRerecord() : go('consent'))} />;
      break;
    case 'creating':
      body = <CreatingStep onDone={finishCreating} />;
      break;
    case 'ready':
      body = <ReadyStep onDone={complete} />;
      break;
  }

  return (
    <div className={styles.flow}>
      <div className={styles.progress}>
        <StepBar index={ORDER.indexOf(step)} total={ORDER.length} />
      </div>
      {body}
    </div>
  );
}
