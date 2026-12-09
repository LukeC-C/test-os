import { useConfigStore } from './configStore';
import { defaultRaw } from './defaults';

it('keeps the last good config when a bad one arrives (Review Focus 3)', () => {
  const before = useConfigStore.getState().config;
  useConfigStore.getState().applyRaw({ system: {}, workspaces: [] });
  expect(useConfigStore.getState().config).toBe(before);
  expect(useConfigStore.getState().error).toMatch(/.+/);
});

it('applies a good config and clears the error', () => {
  useConfigStore.getState().applyRaw({ system: {}, workspaces: [] });
  const raw = defaultRaw();
  (raw.system as any).dialHoldMs = 300;
  useConfigStore.getState().applyRaw(raw);
  expect(useConfigStore.getState().config.system.dialHoldMs).toBe(300);
  expect(useConfigStore.getState().error).toBeNull();
});
