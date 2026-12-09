import { useEffect, useMemo } from 'react';
import { useConfig, getConfig } from '../config/configStore';
import { useMusicStore } from '../music/musicStore';
import { useShellStore } from '../shell/store';
import { createShortcutEngine, type ShortcutAction, type Token } from './shortcutEngine';

function dispatch(a: ShortcutAction) {
  const shell = useShellStore.getState();
  switch (a.type) {
    case 'goHome':
      shell.setDialOpen(false);
      shell.goHome();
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
      return e.code || e.key;
    };
    const run = (actions: ShortcutAction[]) => actions.forEach(dispatch);

    const onKeyDown = (e: KeyboardEvent) => {
      const t = toToken(e);
      if (t === 'Super' || engine.superDown()) e.preventDefault();
      run(engine.keyDown(t, Date.now()));
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const t = toToken(e);
      if (t === 'Super') e.preventDefault();
      run(engine.keyUp(t, Date.now()));
    };
    const onWheel = (e: WheelEvent) => {
      const actions = engine.wheel(e.deltaY, Date.now());
      if (actions.length) e.preventDefault();
      run(actions);
    };
    const onBlur = () => {
      engine.reset();
      if (useShellStore.getState().dialOpen) useShellStore.getState().setDialOpen(false);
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
