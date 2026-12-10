import { safeStorage, storageKey } from './persist';

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

test('safeStorage survives throwing localStorage', () => {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('blocked');
  });
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('blocked');
  });
  expect(safeStorage.getItem('x')).toBeNull();
  expect(() => safeStorage.setItem('x', '1')).not.toThrow();
  expect(() => safeStorage.removeItem('x')).not.toThrow();
});

test('storage keys use the v2 prefix', () => {
  expect(storageKey('study')).toBe('golos-v2-study');
});
