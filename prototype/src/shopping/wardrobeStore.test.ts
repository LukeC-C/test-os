import { useWardrobeStore } from './wardrobeStore';

it('reports a full storage instead of crashing, and keeps nothing it could not save', () => {
  const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('full', 'QuotaExceededError');
  });
  expect(() => useWardrobeStore.getState().add('data:image/jpeg;base64,xx')).not.toThrow();
  expect(useWardrobeStore.getState().error).toBe('Storage full. Remove some photos.');
  expect(useWardrobeStore.getState().photos).toEqual([]);
  spy.mockRestore();
});

it('adds and removes photos, clearing the error', () => {
  useWardrobeStore.setState({ error: 'Storage full. Remove some photos.' });
  useWardrobeStore.getState().add('data:image/jpeg;base64,aa');
  expect(useWardrobeStore.getState().error).toBeNull();
  const [photo] = useWardrobeStore.getState().photos;
  expect(JSON.parse(localStorage.getItem('wos.wardrobe')!).state.photos).toHaveLength(1);
  useWardrobeStore.getState().remove(photo.id);
  expect(useWardrobeStore.getState().photos).toEqual([]);
});
