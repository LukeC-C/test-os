import { useEffect } from 'react';
import { useConfigStore } from '../config/configStore';
import Dial from '../dial/Dial';
import HomeScreen from '../home/HomeScreen';
import { trackPointer } from '../input/pointer';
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
  const configError = useConfigStore((s) => s.error);

  useEffect(() => trackPointer(), []);
  useEffect(() => {
    if (configError) useToastStore.getState().push(`Config error, keeping the last good config: ${configError}`);
  }, [configError]);

  return (
    <>
      {view.kind === 'home' ? <HomeScreen /> : <WorkspaceView key={view.id} id={view.id} />}
      {view.kind === 'home' && dialOpen && <Dial />}
      <VolumeHud />
      <Toasts />
    </>
  );
}
