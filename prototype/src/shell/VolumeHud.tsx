import { useEffect, useRef, useState } from 'react';
import { useOverlayRegion } from '../host/regions';
import { useShellStore } from './store';

export default function VolumeHud() {
  const volume = useShellStore((s) => s.volume);
  const [visible, setVisible] = useState(false);
  const first = useRef(true);
  const box = useRef<HTMLDivElement>(null);
  useOverlayRegion(box, visible);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setVisible(true);
    const t = setTimeout(() => setVisible(false), 1200);
    return () => clearTimeout(t);
  }, [volume]);

  if (!visible) return null;
  return (
    <div ref={box} className="volume-hud" role="status">
      <span>Volume {volume}</span>
      <div className="volume-hud__bar"><div style={{ width: `${volume}%` }} /></div>
    </div>
  );
}
