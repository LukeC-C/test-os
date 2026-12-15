import type {
  DesktopApp,
  KeyFeedEvent,
  PermissionBlocked,
  PermissionRequest,
  ViewEvent,
  WosBridge,
} from '../host/bridge';

type Listener<T> = (v: T) => void;

/** A WosBridge for tests: every call is recorded in `calls['area.method']`, and `emit` drives the on* listeners. */
export interface FakeBridge extends WosBridge {
  calls: Record<string, unknown[][]>;
  emit: {
    config(local: unknown, error?: string | null): void;
    view(e: ViewEvent): void;
    key(e: KeyFeedEvent): void;
    volume(v: number): void;
    permission(r: PermissionRequest): void;
    blocked(b: PermissionBlocked): void;
    download(d: { name: string; path: string }): void;
  };
}

export function fakeBridge(opts: { local?: unknown; error?: string | null; apps?: DesktopApp[] } = {}): FakeBridge {
  const calls: Record<string, unknown[][]> = {};
  const record = (name: string) => (...args: unknown[]) => {
    (calls[name] ??= []).push(args);
  };
  const channel = <T>() => {
    const set = new Set<Listener<T>>();
    return {
      on: (cb: Listener<T>) => {
        set.add(cb);
        return () => void set.delete(cb);
      },
      emit: (v: T) => set.forEach((cb) => cb(v)),
    };
  };
  const config = channel<{ local: unknown; error: string | null }>();
  const views = channel<ViewEvent>();
  const keys = channel<KeyFeedEvent>();
  const volume = channel<number>();
  const permissions = channel<PermissionRequest>();
  const blocked = channel<PermissionBlocked>();
  const downloads = channel<{ name: string; path: string }>();

  return {
    calls,
    emit: {
      config: (local, error = null) => config.emit({ local, error }),
      view: views.emit,
      key: keys.emit,
      volume: volume.emit,
      permission: permissions.emit,
      blocked: blocked.emit,
      download: downloads.emit,
    },
    config: {
      initial: () => ({ local: opts.local ?? null, error: opts.error ?? null }),
      onLocal: (cb) => config.on(({ local, error }) => cb(local, error)),
    },
    views: {
      show: record('views.show'),
      hide: record('views.hide'),
      close: record('views.close'),
      nav: record('views.nav'),
      freeze: record('views.freeze'),
      onEvent: views.on,
    },
    keys: { onEvent: keys.on },
    system: {
      setVolume: record('system.setVolume'),
      onVolume: volume.on,
      raise: record('system.raise'),
      setUiScale: record('system.setUiScale'),
      setSleepAfterMin: record('system.setSleepAfterMin'),
      setChromeOnly: record('system.setChromeOnly'),
    },
    apps: {
      list: async () => opts.apps ?? [],
      launch: record('apps.launch'),
      openInChrome: record('apps.openInChrome'),
      setLocked: record('apps.setLocked'),
    },
    overlay: { setRegions: record('overlay.setRegions'), setFocusable: record('overlay.setFocusable') },
    permissions: {
      onRequest: permissions.on,
      answer: record('permissions.answer'),
      onBlocked: blocked.on,
      forget: record('permissions.forget'),
    },
    downloads: { onDone: downloads.on, show: record('downloads.show'), savePdf: record('downloads.savePdf') },
  };
}
