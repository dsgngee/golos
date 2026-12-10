import { t } from '../content/ru';
import { useSettings } from '../store/settings';
import { useUi } from '../store/ui';
import { useVoice } from '../store/voice';
import { useNav } from './navigation';

export type ScenarioId = 'reset';

export const SCENARIOS: readonly ScenarioId[] = ['reset'];

export const scenarioLabels: Record<ScenarioId, string> = t.prototype.scenarios;

export function runScenario(id: ScenarioId): void {
  switch (id) {
    case 'reset':
      useNav.getState().reset();
      useUi.getState().hideBanner();
      useVoice.getState().reset();
      useSettings.getState().reset();
      return;
  }
}
