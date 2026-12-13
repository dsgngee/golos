import { t } from '../content/ru';
import { useChat } from '../store/chat';
import { useClips } from '../store/clips';
import { useClock, today, todayDate } from '../store/clock';
import { useFlow } from '../store/flow';
import { useMaterials } from '../store/materials';
import { useProto, type ForcedKey } from '../store/proto';
import { useSettings } from '../store/settings';
import { useStudy } from '../store/study';
import { useUi } from '../store/ui';
import { useVoice } from '../store/voice';
import { useNav } from './navigation';

export type ScenarioId =
  | 'reset'
  | 'ready'
  | 'nextDay'
  | 'cloneNone'
  | 'cloneCreating'
  | 'micDenied'
  | 'recordError'
  | 'forceUnrecognized'
  | 'offline'
  | 'missedDay'
  | 'dataDeleted'
  | 'sessionDone';

export const SCENARIOS: readonly ScenarioId[] = [
  'reset',
  'nextDay',
  'ready',
  'cloneNone',
  'cloneCreating',
  'micDenied',
  'recordError',
  'forceUnrecognized',
  'offline',
  'missedDay',
  'dataDeleted',
  'sessionDone',
];

export const scenarioLabels: Record<ScenarioId, string> = t.prototype.scenarios;

function ready() {
  useNav.getState().reset();
  useUi.getState().hideBanner();
  useFlow.getState().close();
  useClips.getState().clearAll();
  useChat.getState().reset();
  useMaterials.getState().reset();
  useProto.getState().clearForced();
  useVoice.getState().reset();
  useVoice.setState({ onboardingDone: true, clone: 'ready', consent: true, step: 'ready', createdAt: todayDate().toISOString() });
  useStudy.getState().reset();
  useStudy.getState().seedExperienced(today());
}

const forced = (k: ForcedKey) => {
  ready();
  useProto.getState().setForced(k, true);
};

export function runScenario(id: ScenarioId): void {
  switch (id) {
    case 'reset':
      useNav.getState().reset();
      useUi.getState().hideBanner();
      useFlow.getState().close();
      useClips.getState().clearAll();
      useChat.getState().reset();
      useMaterials.getState().reset();
      useProto.getState().clearForced();
      useProto.getState().resetVariants();
      useVoice.getState().reset();
      useStudy.getState().reset();
      useSettings.getState().reset();
      useClock.getState().reset();
      return;
    case 'nextDay':
      // Wie die übrigen Szenarien zurück zum Tab `today`: Dort sind neues Datum und neu berechnete Wiederholungen sichtbar.
      useClock.getState().nextDay();
      useFlow.getState().close();
      useNav.getState().reset();
      return;
    case 'ready':
      ready();
      return;
    case 'cloneNone':
      ready();
      useVoice.getState().deleteVoice();
      return;
    case 'cloneCreating':
      ready();
      useVoice.setState({ clone: 'creating', createdAt: null });
      return;
    case 'micDenied':
    case 'recordError':
    case 'forceUnrecognized':
    case 'offline':
      forced(id);
      return;
    case 'missedDay':
      ready();
      for (let i = 0; i < 3; i++) useClock.getState().nextDay();
      return;
    case 'dataDeleted':
      ready();
      useVoice.getState().deleteVoice();
      useClips.getState().clearAll();
      useChat.getState().reset();
      useStudy.getState().clearDiarySeed();
      return;
    case 'sessionDone': {
      ready();
      useStudy.getState().startToday();
      const queue = useStudy.getState().session?.queue ?? [];
      queue.forEach((q) => useStudy.getState().completeItem(q.phraseId, 'good'));
      useStudy.getState().endSession();
      return;
    }
  }
}
