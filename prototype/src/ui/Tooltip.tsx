import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useConfig } from '../config/configStore';

/** Shows `text` (a shortcut) after hovering for the configured delay (spec §6.2: 1 s). */
export default function Tooltip({ text, children }: { text: string; children: ReactNode }) {
  const delay = useConfig().system.tooltipDelayMs;
  const [shown, setShown] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <span
      className="tooltip-anchor"
      onMouseEnter={() => {
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setShown(true), delay);
      }}
      onMouseLeave={() => {
        clearTimeout(timer.current);
        setShown(false);
      }}
    >
      {children}
      {shown && (
        <span role="tooltip" className="tooltip">
          {text}
        </span>
      )}
    </span>
  );
}
