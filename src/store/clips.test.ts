import { useClips } from './clips';

test('clearAll revokes every url', () => {
  const revoke = vi.fn();
  (URL as unknown as { revokeObjectURL: typeof revoke }).revokeObjectURL = revoke;
  const c = useClips.getState();
  c.add({ phraseId: 'a', url: 'blob:1', durationMs: 1000, day: '2026-12-10', at: 1 });
  c.add({ phraseId: 'a', url: 'blob:2', durationMs: 1000, day: '2026-12-10', at: 2 });
  c.add({ phraseId: 'b', url: 'blob:3', durationMs: 1000, day: '2026-12-10', at: 3 });
  expect(useClips.getState().forPhrase('a')).toHaveLength(2);
  useClips.getState().clearAll();
  expect(revoke).toHaveBeenCalledTimes(3);
  expect(revoke).toHaveBeenCalledWith('blob:2');
  expect(useClips.getState().forPhrase('a')).toHaveLength(0);
});
