import { useEffect } from 'react';
import { useConfigStore } from '../config/configStore';
import HomeScreen from '../home/HomeScreen';
import { trackPointer } from '../input/pointer';
import { useShortcuts } from '../input/useShortcuts';
import Toasts from '../ui/Toasts';
import { useToastStore } from '../ui/toastStore';
import { useShellStore } from './store';
import VolumeHud from './VolumeHud';

export default function Shell() {
  useShortcuts();
  const view = useShellStore((s) => s.view);
  const configError = useConfigStore((s) => s.error);

  useEffect(() => trackPointer(), []);
  useEffect(() => {
    if (configError) useToastStore.getState().push(`Config error, keeping the last good config: ${configError}`);
  }, [configError]);

  return (
    <>
      {view.kind === 'home' ? <HomeScreen /> : <main data-testid={`workspace-${view.id}`} />}
      <VolumeHud />
      <Toasts />
    </>
  );
}
