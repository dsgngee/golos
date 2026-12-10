import { storageKey } from './persist';
import { useProto } from './proto';

beforeEach(() => {
  useProto.getState().clearForced();
  useProto.setState({ variants: { progressMap: 'C' } });
});

test('variant persists and rehydrates', async () => {
  useProto.getState().setVariant('progressMap', 'A');
  const stored = localStorage.getItem(storageKey('proto'))!;
  expect(JSON.parse(stored).state.variants.progressMap).toBe('A');
  useProto.setState({ variants: { progressMap: 'C' } });
  localStorage.setItem(storageKey('proto'), stored);
  await useProto.persist.rehydrate();
  expect(useProto.getState().variants.progressMap).toBe('A');
});

test('clearForced resets all four', () => {
  const p = useProto.getState();
  (['micDenied', 'recordError', 'forceUnrecognized', 'offline'] as const).forEach((k) => p.setForced(k, true));
  expect(useProto.getState()).toMatchObject({ micDenied: true, recordError: true, forceUnrecognized: true, offline: true });
  p.clearForced();
  expect(useProto.getState()).toMatchObject({ micDenied: false, recordError: false, forceUnrecognized: false, offline: false });
});

test('forced states are not persisted', () => {
  useProto.getState().setForced('offline', true);
  expect(JSON.parse(localStorage.getItem(storageKey('proto'))!).state).toEqual({ variants: { progressMap: 'C' } });
});
