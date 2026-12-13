import { fakeBridge } from '../test/fakeBridge';
import { getHost, isShell } from './useHost';

it('getHost is null without the bridge and returns it when present', () => {
  expect(getHost()).toBeNull();
  expect(isShell()).toBe(false);
  const bridge = fakeBridge();
  (window as unknown as { wos?: unknown }).wos = bridge;
  expect(isShell()).toBe(true);
  expect(getHost()).toBe(bridge);
  delete (window as unknown as { wos?: unknown }).wos;
});
