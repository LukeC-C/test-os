// A broken local.json when the shell starts keeps the last good config (design §9), and doesn't overwrite it.
import { fakeBridge } from '../test/fakeBridge';
import { getConfig, LAST_GOOD_KEY, useConfigStore } from './configStore';
import { startConfig } from './load';

const reboot = () => useConfigStore.setState(useConfigStore.getInitialState(), true);

let stop: (() => void) | null = null;
afterEach(() => {
  stop?.();
  stop = null;
});

function bootGood(): void {
  stop = startConfig(fakeBridge({ local: { workspaces: { school: { name: 'My school' } } } }));
  expect(getConfig().workspaces.school.name).toBe('My school');
  stop();
  reboot();
}

it('keeps the last good config when local.json is unreadable at boot', () => {
  bootGood();
  stop = startConfig(fakeBridge({ error: 'local.json: Unexpected token } in JSON' }));
  expect(getConfig().workspaces.school.name).toBe('My school');
  expect(useConfigStore.getState().error).toContain('Unexpected token');
  expect(localStorage.getItem(LAST_GOOD_KEY)).toContain('My school');
});

it('keeps the last good config when local.json fails validation at boot', () => {
  bootGood();
  stop = startConfig(fakeBridge({ local: { workspaces: { school: { name: 42 } } } }));
  expect(getConfig().workspaces.school.name).toBe('My school');
  expect(useConfigStore.getState().error).toBeTruthy();
  expect(localStorage.getItem(LAST_GOOD_KEY)).toContain('My school');
});

it('starts on the shell defaults when local.json is broken and nothing good was saved', () => {
  stop = startConfig(fakeBridge({ error: 'local.json: Unexpected token' }));
  expect(getConfig().system.demo).toBe(false);
  expect(getConfig().system.superKey).toBe('Meta');
  expect(useConfigStore.getState().error).toContain('Unexpected token');
});
