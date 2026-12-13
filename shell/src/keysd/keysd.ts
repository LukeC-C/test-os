// The keys daemon (design §6.4). Win combos never reach apps in a VM window or a Wayland session, so this
// small root service reads every keyboard and mouse from /dev/input and serves the shortcut feed on a
// Unix socket: one JSON KeyFeedEvent per line, to every client. KeyFilter decides what leaves; this file
// never logs a key.
//
// Each open device keeps a libuv threadpool thread in a blocking read, so the pool is widened before any
// file is opened.
process.env.UV_THREADPOOL_SIZE ??= '16';

import { chmodSync, createReadStream, mkdirSync, readdirSync, realpathSync, unlinkSync, type ReadStream } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { EVENT_SIZE, parseEvents } from './evdev';
import { KeyFilter } from './filter';
import type { KeyFeedEvent } from '../../../prototype/src/host/bridge';

const BY_PATH = '/dev/input/by-path';
const SOCKET = process.env.WOS_KEYS_SOCKET ?? '/run/wos-keys/keys.sock';
const RESCAN_MS = 5000;
const MAX_BACKLOG = 1 << 20;

const clients = new Set<net.Socket>();
const devices = new Map<string, ReadStream>();
let filter = new KeyFilter();

function broadcast(e: KeyFeedEvent): void {
  const line = `${JSON.stringify(e)}\n`;
  for (const c of clients) {
    if (c.writableLength > MAX_BACKLOG) c.destroy(); // a client that stopped reading
    else c.write(line);
  }
}

/** A device went away, maybe mid-chord: start clean, and tell clients nothing is held any more. */
function releaseAll(): void {
  filter = new KeyFilter();
  for (const token of ['Super', 'Control', 'Alt']) broadcast({ kind: 'up', token });
}

function open(dev: string): void {
  const carry = { rest: Buffer.alloc(0) };
  const stream = createReadStream(dev, { highWaterMark: EVENT_SIZE * 64 });
  devices.set(dev, stream);
  stream.on('data', (chunk) => {
    for (const e of parseEvents(chunk as Buffer, carry)) for (const out of filter.onEvent(e)) broadcast(out);
  });
  const drop = () => {
    if (devices.get(dev) !== stream) return;
    devices.delete(dev);
    stream.destroy();
    console.log(`keysd: lost ${dev}`);
    releaseAll();
  };
  stream.on('error', drop);
  stream.on('close', drop);
  console.log(`keysd: reading ${dev}`);
}

/** Every keyboard and mouse event device, by its real /dev/input/event* path. */
function scan(): void {
  let names: string[] = [];
  try {
    names = readdirSync(BY_PATH);
  } catch {
    return; // no input devices yet
  }
  for (const name of names) {
    if (!/-event-(kbd|mouse)$/.test(name)) continue;
    let dev: string;
    try {
      dev = realpathSync(path.join(BY_PATH, name));
    } catch {
      continue;
    }
    if (!devices.has(dev)) open(dev);
  }
}

function serve(): void {
  mkdirSync(path.dirname(SOCKET), { recursive: true });
  try {
    unlinkSync(SOCKET);
  } catch {
    /* no stale socket */
  }
  process.umask(0o117); // the socket is created 0660: root and the shell's group
  const server = net.createServer((c) => {
    clients.add(c);
    c.on('close', () => clients.delete(c));
    c.on('error', () => clients.delete(c));
    c.on('data', () => {
      /* clients don't talk */
    });
  });
  server.listen(SOCKET, () => {
    chmodSync(SOCKET, 0o660);
    console.log(`keysd: serving ${SOCKET}`);
  });
  const quit = () => {
    server.close();
    try {
      unlinkSync(SOCKET);
    } catch {
      /* already gone */
    }
    process.exit(0);
  };
  process.on('SIGTERM', quit);
  process.on('SIGINT', quit);
}

serve();
scan();
setInterval(scan, RESCAN_MS);
