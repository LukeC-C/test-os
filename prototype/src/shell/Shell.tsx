import { useEffect } from 'react';
import { useConfigStore } from '../config/configStore';
import Dial from '../dial/Dial';
import OverlayPortal, { LAUNCHER_NAME } from '../host/OverlayPortal';
import Launcher from '../host/Launcher';
import PermissionPrompt from '../host/PermissionPrompt';
import { getHost } from '../host/useHost';
import HomeScreen from '../home/HomeScreen';
import { trackPointer } from '../input/pointer';
import { isAccessible } from '../locks/locks';
import LockMenu from '../locks/LockMenu';
import MusicOverlay from '../music/MusicOverlay';
import { useLockStore } from '../locks/lockStore';
import { useShortcuts } from '../input/useShortcuts';
import Toasts from '../ui/Toasts';
import { useToastStore } from '../ui/toastStore';
import WorkspaceView from '../workspace/WorkspaceView';
import { useShellStore } from './store';
import VolumeHud from './VolumeHud';

export default function Shell() {
  useShortcuts();
  const view = useShellStore((s) => s.view);
  const dialOpen = useShellStore((s) => s.dialOpen);
  const lockMenuOpen = useShellStore((s) => s.lockMenuOpen);
  const configError = useConfigStore((s) => s.error);

  useEffect(() => trackPointer(), []);
  // Expire locks and enforce them on whatever is on screen.
  useEffect(() => {
    const t = setInterval(() => {
      useLockStore.getState().prune();
      const v = useShellStore.getState().view;
      if (v.kind === 'workspace' && !isAccessible(v.id, useLockStore.getState().locks, Date.now())) {
        useShellStore.getState().closeWorkspace(v.id);
      }
    }, 1000);
    return () => clearInterval(t);
  }, []);
  // The real volume, as the shell reads it.
  useEffect(() => getHost()?.system.onVolume((v) => useShellStore.getState().syncVolume(v)), []);
  // A finished download says so, with a way to its folder.
  useEffect(
    () =>
      getHost()?.downloads.onDone(({ name, path }) =>
        useToastStore.getState().push(`Downloaded ${name}`, { action: { label: 'Show in folder', run: () => getHost()?.downloads.show(path) } }),
      ),
    [],
  );
  useEffect(() => {
    if (configError) useToastStore.getState().push(`Config error, keeping the last good config: ${configError}`);
  }, [configError]);

  return (
    <>
      {view.kind === 'home' ? <HomeScreen /> : <WorkspaceView key={view.id} id={view.id} />}
      {view.kind === 'home' && dialOpen && <Dial />}
      {view.kind === 'workspace' && lockMenuOpen && <LockMenu />}
      <OverlayPortal>
        <MusicOverlay />
        <VolumeHud />
        <Toasts />
        <PermissionPrompt />
      </OverlayPortal>
      <OverlayPortal name={LAUNCHER_NAME}>
        <Launcher />
      </OverlayPortal>
    </>
  );
}
