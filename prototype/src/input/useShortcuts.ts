import { useEffect, useMemo } from 'react';
import { useConfig, getConfig } from '../config/configStore';
import { getHost } from '../host/useHost';
import { useMusicStore } from '../music/musicStore';
import { useShellStore } from '../shell/store';
import { createShortcutEngine, type ShortcutAction, type Token } from './shortcutEngine';

function dispatch(a: ShortcutAction) {
  const shell = useShellStore.getState();
  switch (a.type) {
    case 'goHome':
      shell.setDialOpen(false);
      shell.goHome();
      getHost()?.system.raise(); // in front of any native app (design §6.3)
      return;
    case 'volume':
      shell.setVolume(shell.volume + a.delta);
      return;
    case 'toggleMusic':
      shell.toggleMusic();
      return;
    case 'dialOpen':
      shell.setDialOpen(true);
      return;
    case 'dialCancel':
      shell.setDialOpen(false);
      return;
    case 'dialRelease': {
      const hover = shell.dialHover;
      if (typeof hover === 'number') {
        const id = getConfig().system.workspaceOrder[hover];
        if (id) shell.openWorkspace(id);
      }
      useShellStore.getState().setDialOpen(false);
      return;
    }
    case 'lockMenu': {
      if (shell.view.kind !== 'workspace') return;
      if (getConfig().workspaces[shell.view.id].lockType === null) return;
      shell.setLockMenuOpen(true);
      return;
    }
    case 'playPause':
      useMusicStore.getState().playPause();
      return;
    case 'prevTrack':
      useMusicStore.getState().prev();
      return;
    case 'nextTrack':
      useMusicStore.getState().next();
      return;
    case 'launcher':
      shell.setDialOpen(false);
      shell.setLauncherOpen(!shell.launcherOpen);
      return;
  }
}

export function useShortcuts(): void {
  const { dialHoldMs, volumeStep, superKey } = useConfig().system;

  const engine = useMemo(
    () =>
      createShortcutEngine({
        dialHoldMs,
        volumeStep,
        isHome: () => useShellStore.getState().view.kind === 'home',
      }),
    [dialHoldMs, volumeStep],
  );

  useEffect(() => {
    const toToken = (e: KeyboardEvent): Token => {
      if (e.key === 'Meta' || e.key === superKey) return 'Super';
      if (e.key === 'Control') return 'Control';
      if (e.key === 'Alt') return 'Alt';
      return e.code || e.key;
    };
    const run = (actions: ShortcutAction[]) => actions.forEach(dispatch);
    const closeDial = () => {
      if (useShellStore.getState().dialOpen) useShellStore.getState().setDialOpen(false);
    };

    // In the shell, keys come from the keys daemon's feed, whatever has focus (design §6.4). The DOM
    // listeners below only fill in while the feed is down (main then passes on keys from web views too).
    const host = getHost();
    let feedUp = false;
    const domActive = () => !host || !feedUp;
    const offFeed = host?.keys.onEvent((e) => {
      const now = Date.now();
      switch (e.kind) {
        case 'status':
          if (e.connected === feedUp) return;
          feedUp = e.connected;
          engine.reset(); // whatever was held is unknown now
          closeDial();
          return;
        case 'down':
          return run(engine.keyDown(e.token, now));
        case 'up':
          return run(engine.keyUp(e.token, now));
        case 'wheel':
          return run(engine.wheel(e.deltaY, now));
      }
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (!domActive()) return;
      const t = toToken(e);
      if (t === 'Super' || engine.superDown()) e.preventDefault();
      run(engine.keyDown(t, Date.now()));
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (!domActive()) return;
      const t = toToken(e);
      if (t === 'Super') e.preventDefault();
      run(engine.keyUp(t, Date.now()));
    };
    const onWheel = (e: WheelEvent) => {
      if (!domActive()) return;
      const actions = engine.wheel(e.deltaY, Date.now());
      if (actions.length) e.preventDefault();
      run(actions);
    };
    const onBlur = () => {
      if (!domActive()) return; // the feed still sees the keys
      engine.reset();
      closeDial();
    };
    const onFullscreen = () => {
      const kb = (navigator as Navigator & { keyboard?: { lock?: () => Promise<void> } }).keyboard;
      if (document.fullscreenElement) kb?.lock?.().catch(() => {});
    };

    const timer = setInterval(() => run(engine.tick(Date.now())), 50);
    window.addEventListener('keydown', onKeyDown, { capture: true });
    window.addEventListener('keyup', onKeyUp, { capture: true });
    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('blur', onBlur);
    document.addEventListener('fullscreenchange', onFullscreen);
    return () => {
      offFeed?.();
      clearInterval(timer);
      window.removeEventListener('keydown', onKeyDown, { capture: true });
      window.removeEventListener('keyup', onKeyUp, { capture: true });
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('fullscreenchange', onFullscreen);
      engine.reset();
    };
  }, [engine, superKey]);
}
