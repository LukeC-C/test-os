import net from 'node:net';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { KeyFeedEvent } from '../../prototype/src/host/bridge';
import { connectKeysFeed } from './keysFeed';

const sock = () => path.join(mkdtempSync(path.join(tmpdir(), 'wos-keys-')), 'keys.sock');
function serve(file: string, clients: net.Socket[]): Promise<net.Server> {
  return new Promise((resolve) => {
    const server = net.createServer((c) => clients.push(c));
    server.listen(file, () => resolve(server));
  });
}
const until = async (ok: () => boolean) => {
  for (let i = 0; i < 100 && !ok(); i++) await new Promise((r) => setTimeout(r, 20));
  expect(ok()).toBe(true);
};

it('turns lines into events, and reports the connection going and coming back', async () => {
  const file = sock();
  const clients: net.Socket[] = [];
  let server = await serve(file, clients);
  const seen: KeyFeedEvent[] = [];
  const stop = connectKeysFeed(file, (e: KeyFeedEvent) => seen.push(e), { retryMs: 50 });
  await until(() => clients.length === 1);
  clients[0].write('{"kind":"down","token":"Super"}\n{"kind":"wh');
  clients[0].write('eel","deltaY":-100}\nnot json\n{"kind":"nope"}\n');
  await until(() => seen.length === 3);
  expect(seen).toEqual([
    { kind: 'status', connected: true },
    { kind: 'down', token: 'Super' },
    { kind: 'wheel', deltaY: -100 },
  ]);

  for (const c of clients) c.destroy();
  await new Promise<void>((r) => server.close(() => r()));
  await until(() => seen.length === 4);
  expect(seen[3]).toEqual({ kind: 'status', connected: false });
  server = await serve(file, clients);
  await until(() => seen.length === 5);
  expect(seen[4]).toEqual({ kind: 'status', connected: true });
  stop();
  for (const c of clients) c.destroy();
  await new Promise<void>((r) => server.close(() => r()));
});
