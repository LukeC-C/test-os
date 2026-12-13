// Real volume (design §6.4): the default PipeWire sink through wpctl, polled so changes made elsewhere
// (Plasma's own controls, a headset) reach the shell's HUD.
import { execFile } from 'node:child_process';

const SINK = '@DEFAULT_AUDIO_SINK@';
const POLL_MS = 2000;

/** `wpctl get-volume` output as a percentage: "Volume: 0.45 [MUTED]" is 45. */
export function parseVolume(out: string): number | null {
  const m = /Volume:\s*(\d+(?:\.\d+)?|\.\d+)/.exec(out);
  return m ? Math.round(parseFloat(m[1]) * 100) : null;
}

function wpctl(args: string[]): Promise<string> {
  return new Promise((resolve, reject) =>
    execFile('wpctl', args, { timeout: 2000 }, (err, stdout) => (err ? reject(err) : resolve(String(stdout)))),
  );
}

export interface Volume {
  set(pct: number): Promise<void>;
  /** The last level read or set, if any. */
  current(): number | null;
  stop(): void;
}

/** Reads the volume now and every 2 s, reporting each change; `set` changes it without an echo. */
export function startVolume(
  emit: (pct: number) => void,
  opts: { run?: (args: string[]) => Promise<string>; every?: (fn: () => Promise<void>, ms: number) => void } = {},
): Volume {
  const run = opts.run ?? wpctl;
  let last: number | null = null;
  const poll = async () => {
    try {
      const v = parseVolume(await run(['get-volume', SINK]));
      if (v !== null && v !== last) {
        last = v;
        emit(v);
      }
    } catch {
      /* no wpctl or no sink (yet): try again next time */
    }
  };
  let timer: NodeJS.Timeout | undefined;
  if (opts.every) {
    opts.every(poll, POLL_MS);
  } else {
    timer = setInterval(() => void poll(), POLL_MS);
    timer.unref();
    void poll();
  }
  return {
    async set(pct) {
      const p = Math.max(0, Math.min(100, Math.round(pct)));
      last = p;
      try {
        await run(['set-volume', SINK, (p / 100).toFixed(2)]);
      } catch {
        /* the poll will put the HUD back to the real level */
      }
    },
    current: () => last,
    stop() {
      clearInterval(timer);
    },
  };
}
