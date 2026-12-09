import { bootConfig, LAST_GOOD_KEY, useConfigStore } from './configStore';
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

it('saves each good config as the last good one; a bad one never replaces it', () => {
  const raw = defaultRaw();
  useConfigStore.getState().applyRaw(raw);
  expect(JSON.parse(localStorage.getItem(LAST_GOOD_KEY)!)).toEqual(raw);
  useConfigStore.getState().applyRaw({ system: {}, workspaces: [] });
  expect(JSON.parse(localStorage.getItem(LAST_GOOD_KEY)!)).toEqual(raw);
});

it('boots from the last good config when the committed files are invalid, and reports why', () => {
  const good = defaultRaw();
  (good.system as any).dialHoldMs = 321;
  const broken = defaultRaw();
  (broken.workspaces[0] as any).agents[0].mock.bubbles = ['one two three four five six seven eight nine'];
  const booted = bootConfig(broken, JSON.stringify(good));
  expect(booted.config.system.dialHoldMs).toBe(321);
  expect(booted.error).toMatch(/.+/);
  expect(bootConfig(defaultRaw(), null).error).toBeNull();
  expect(() => bootConfig(broken, null)).toThrow(/invalid/);
  expect(() => bootConfig(broken, 'not json')).toThrow(/invalid/);
});
