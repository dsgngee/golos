import { useClips } from '../store/clips';
import { useClock } from '../store/clock';
import { useFlow } from '../store/flow';
import { useMaterials } from '../store/materials';
import { useProto } from '../store/proto';
import { useSettings } from '../store/settings';
import { useStudy } from '../store/study';
import { useUi } from '../store/ui';
import { useVoice } from '../store/voice';
import { useNav } from './navigation';
import { runScenario, type ScenarioId } from './scenarios';

const stores = {
  settings: useSettings,
  voice: useVoice,
  nav: useNav,
  ui: useUi,
  study: useStudy,
  clock: useClock,
  proto: useProto,
  clips: useClips,
  materials: useMaterials,
  flow: useFlow,
};

declare global {
  interface Window {
    __golos?: { stores: typeof stores; runScenario?: (id: ScenarioId) => void };
  }
}

/** Nur im Dev-Build: Zugriff auf Stores und Szenarien für E2E-Tests. */
export function installDevHooks() {
  if (!import.meta.env.DEV) return;
  window.__golos = { stores, runScenario };
}
