/** Exposes main-process state to end-to-end tests as globalThis.__wos, only when WOS_TEST=1. */
export function exposeTestHooks(api: object): void {
  if (process.env.WOS_TEST !== '1') return;
  const g = globalThis as unknown as { __wos?: object };
  // Property descriptors, not values, so getters stay live.
  g.__wos = Object.defineProperties(g.__wos ?? {}, Object.getOwnPropertyDescriptors(api));
}
