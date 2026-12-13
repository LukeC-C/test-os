// The shell's end of the keys daemon (design §6.4): one JSON KeyFeedEvent per line over a Unix socket,
// reconnecting every 2 s. The connection state is itself an event, so the UI knows when to fall back to
// its own key handling.
import net from 'node:net';
import type { KeyFeedEvent } from '../../prototype/src/host/bridge';

export const keysSocketPath = (): string => process.env.WOS_KEYS_SOCKET ?? '/run/wos-keys/keys.sock';

/** A feed line, if it's a key, release or wheel event; status comes from the connection, not the daemon. */
function parseLine(line: string): KeyFeedEvent | null {
  let v: unknown;
  try {
    v = JSON.parse(line);
  } catch {
    return null;
  }
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, unknown>;
  if ((o.kind === 'down' || o.kind === 'up') && typeof o.token === 'string' && o.token.length <= 32) return { kind: o.kind, token: o.token };
  if (o.kind === 'wheel' && typeof o.deltaY === 'number' && Number.isFinite(o.deltaY)) return { kind: 'wheel', deltaY: o.deltaY };
  return null;
}

export function connectKeysFeed(path: string, emit: (e: KeyFeedEvent) => void, opts: { retryMs?: number } = {}): () => void {
  const retryMs = opts.retryMs ?? 2000;
  let connected = false;
  let stopped = false;
  let sock: net.Socket | null = null;
  let timer: NodeJS.Timeout | undefined;
  const status = (on: boolean) => {
    if (on === connected || stopped) return;
    connected = on;
    emit({ kind: 'status', connected: on });
  };
  const attempt = () => {
    if (stopped) return;
    let buf = '';
    const s = net.connect(path);
    sock = s;
    s.setEncoding('utf8');
    s.on('connect', () => status(true));
    s.on('data', (chunk: string) => {
      buf += chunk;
      for (let i = buf.indexOf('\n'); i >= 0; i = buf.indexOf('\n')) {
        const e = parseLine(buf.slice(0, i));
        buf = buf.slice(i + 1);
        if (e && !stopped) emit(e);
      }
      if (buf.length > 65536) buf = ''; // not a feed
    });
    s.on('error', () => {
      /* 'close' follows */
    });
    s.on('close', () => {
      if (sock === s) sock = null;
      status(false);
      if (!stopped) timer = setTimeout(attempt, retryMs);
    });
  };
  attempt();
  return () => {
    stopped = true;
    clearTimeout(timer);
    sock?.destroy();
  };
}
