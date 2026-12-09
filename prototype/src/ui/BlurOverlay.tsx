import type { ReactNode } from 'react';

/** Blurs and dims whatever is behind it, with its children centered on top. */
export default function BlurOverlay({ children }: { children: ReactNode }) {
  return <div className="blur-overlay">{children}</div>;
}
