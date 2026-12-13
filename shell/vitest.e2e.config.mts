import { defineConfig } from 'vitest/config';

// End-to-end tests launch the built shell with Playwright's Electron support; run under xvfb-run.
export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['e2e/**/*.e2e.ts'],
    testTimeout: 60_000,
    hookTimeout: 60_000,
    fileParallelism: false,
  },
});
