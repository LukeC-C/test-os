// The owner's runtime local.json: read before the first render, then watched.
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, it } from 'vitest';
import { launchShell, overlayPage, tempHome, type Shell } from './launch';

let shell: Shell | null = null;
afterEach(async () => {
  await shell?.close();
  shell = null;
});

it('an invalid local.json at boot keeps the defaults and shows the config error', async () => {
  const home = tempHome();
  writeFileSync(path.join(home, '.config', 'workspace-os', 'local.json'), '{"system":');
  shell = await launchShell({ home });
  await (await overlayPage(shell)).getByText(/Config error, keeping the last good config: local.json/).waitFor();
});

it('an edit to local.json reaches the running UI', async () => {
  shell = await launchShell();
  writeFileSync(path.join(shell.configDir, 'local.json'), '{"system":');
  await (await overlayPage(shell)).getByText(/Config error, keeping the last good config: local.json/).waitFor({ timeout: 5000 });
});
