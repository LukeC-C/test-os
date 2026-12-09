// End-to-end smoke run in real Chromium (preinstalled Playwright; not a package dependency).
//   node scripts/smoke.mjs         build must exist; serves dist/, walks every Workspace via the dial,
//                                  saves screenshots to $SMOKE_OUT (default ./smoke-out)
//   node scripts/smoke.mjs --hmr   dev server; edits school.json: a valid edit updates the UI live and keeps
//                                  unsaved state, an invalid one shows a toast, and a reload still renders
// Exits non-zero on any failure or any console error.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const hmr = process.argv.includes('--hmr');
const port = hmr ? 5173 : 4173;
const base = `http://localhost:${port}/`;
const out = resolve(process.env.SMOKE_OUT ?? join(root, 'smoke-out'));
const order = ['school', 'work', 'personal', 'design', 'shopping', 'calendar', 'admin'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function startServer() {
  const args = hmr ? ['vite', '--port', String(port), '--strictPort'] : ['vite', 'preview', '--port', String(port), '--strictPort'];
  const child = spawn('npx', args, { cwd: root, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
  let log = '';
  child.stdout.on('data', (d) => (log += d));
  child.stderr.on('data', (d) => (log += d));
  const stop = () => {
    try {
      process.kill(-child.pid, 'SIGTERM');
    } catch {
      /* already gone */
    }
  };
  return { child, stop, log: () => log };
}

async function waitForServer(server) {
  for (let i = 0; i < 100; i++) {
    if (server.child.exitCode !== null) throw new Error(`server exited:\n${server.log()}`);
    try {
      if ((await fetch(base)).ok) return;
    } catch {
      /* not up yet */
    }
    await sleep(200);
  }
  throw new Error(`server did not answer on ${base}:\n${server.log()}`);
}

/** Hold Alt to open the dial, move onto an orb, release. Ends inside that Workspace. */
async function openViaDial(page, ws) {
  await page.mouse.move(800, 450);
  await page.keyboard.down('Alt');
  await sleep(300);
  const orb = page.locator(`.dial__orb[data-ws="${ws}"]`);
  await orb.waitFor({ state: 'visible', timeout: 2000 });
  const box = await orb.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 8 });
  await page.keyboard.up('Alt');
  await page.getByTestId(`workspace-${ws}`).waitFor({ timeout: 3000 });
  await page.getByText('Checking sign-ins…').waitFor({ state: 'detached', timeout: 3000 });
}

/** Ctrl+Alt tap returns Home. */
async function goHome(page) {
  await page.keyboard.down('Control');
  await page.keyboard.down('Alt');
  await page.keyboard.up('Alt');
  await page.keyboard.up('Control');
  await page.locator('.clock').waitFor({ timeout: 2000 });
}

async function run() {
  const server = startServer();
  const browser = await chromium.launch();
  const errors = [];
  try {
    await waitForServer(server);
    const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(base);
    await page.getByTestId('shell').waitFor();

    if (hmr) {
      const file = join(root, 'src/config/workspaces/school.json');
      const original = readFileSync(file);
      await openViaDial(page, 'school');
      const chat = page.getByRole('textbox', { name: 'Message' });
      const toast = page.getByText(/^Config error, keeping the last good config/).first();
      try {
        const json = JSON.parse(original.toString('utf8'));
        // Unsaved state (a chat draft) must survive a config edit: no store is re-created, no reload.
        await chat.fill('keep me');
        writeFileSync(file, JSON.stringify({ ...json, name: 'School HMR' }, null, 2));
        await page.getByText('School HMR').first().waitFor({ timeout: 5000 });
        if ((await chat.inputValue()) !== 'keep me') throw new Error('hmr: a valid config edit wiped unsaved state');
        console.log('hmr: config edit reached the UI, unsaved state kept');
        // An invalid edit keeps the last good config and says so.
        const bad = structuredClone(json);
        bad.agents[0].mock.bubbles = ['one two three four five six seven eight nine'];
        writeFileSync(file, JSON.stringify({ ...bad, name: 'School HMR' }, null, 2));
        await toast.waitFor({ timeout: 5000 });
        await page.getByText('School HMR').first().waitFor({ timeout: 1000 });
        console.log('hmr: invalid edit shows a toast, last good config kept');
        // A reload while the file is still invalid starts from the last good config instead of a blank page.
        await page.reload();
        await page.getByTestId('shell').waitFor({ timeout: 5000 });
        await toast.waitFor({ timeout: 5000 });
        console.log('hmr: reload with an invalid file starts from the last good config');
      } finally {
        writeFileSync(file, original);
      }
    } else {
      mkdirSync(out, { recursive: true });
      for (const ws of order) {
        await openViaDial(page, ws);
        await sleep(400);
        await page.screenshot({ path: join(out, `${ws}.png`) });
        await goHome(page);
      }
      await page.mouse.move(800, 450);
      await page.keyboard.down('Alt');
      await sleep(300);
      await page.locator('.dial').waitFor();
      await page.screenshot({ path: join(out, 'home-dial.png') });
      await page.keyboard.press('Escape');
      await page.keyboard.up('Alt');
      await goHome(page);
      await page.keyboard.down('Alt');
      await page.keyboard.press('s');
      await page.keyboard.up('Alt');
      await page.getByTestId('music-overlay').and(page.locator('[data-visible="true"]')).waitFor({ timeout: 2000 });
      await sleep(300);
      await page.screenshot({ path: join(out, 'home-music.png') });
      console.log(`smoke: 9 screenshots in ${out}`);
    }
    if (errors.length) throw new Error(`console errors:\n${errors.join('\n')}`);
  } finally {
    await browser.close();
    server.stop();
  }
}

run().then(
  () => process.exit(0),
  (e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  },
);
