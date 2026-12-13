import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useConfig } from '../config/configStore';
import OverlayPortal from '../host/OverlayPortal';
import { useOverlayRegion } from '../host/regions';
import { getHost } from '../host/useHost';

/**
 * Shows `text` (a shortcut) after hovering for the configured delay (spec §6.2: 1 s). In the shell the
 * bubble floats in the overlay window at its trigger's position, so it stays visible over web views.
 */
export default function Tooltip({ text, children }: { text: string; children: ReactNode }) {
  const delay = useConfig().system.tooltipDelayMs;
  const [at, setAt] = useState<{ left: number; top: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const anchor = useRef<HTMLSpanElement>(null);
  const bubble = useRef<HTMLSpanElement>(null);
  const floating = getHost() !== null;
  useOverlayRegion(bubble, floating && at !== null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const show = () => {
    const r = anchor.current?.getBoundingClientRect();
    setAt(r ? { left: r.left + r.width / 2, top: r.bottom + 6 } : { left: 0, top: 0 });
  };

  return (
    <span
      ref={anchor}
      className="tooltip-anchor"
      onMouseEnter={() => {
        clearTimeout(timer.current);
        timer.current = setTimeout(show, delay);
      }}
      onMouseLeave={() => {
        clearTimeout(timer.current);
        setAt(null);
      }}
    >
      {children}
      {at &&
        (floating ? (
          <OverlayPortal>
            <span ref={bubble} role="tooltip" className="tooltip tooltip--floating" style={{ left: at.left, top: at.top }}>
              {text}
            </span>
          </OverlayPortal>
        ) : (
          <span role="tooltip" className="tooltip">
            {text}
          </span>
        ))}
    </span>
  );
}
