import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { sendRegions } from './regions';
import { getHost } from './useHost';

export const OVERLAY_NAME = 'wos-overlay';

let overlayWin: Window | null = null;
let styleWatch: MutationObserver | null = null;

const isStyle = (n: Node): n is HTMLElement =>
  n instanceof HTMLElement && (n.tagName === 'STYLE' || (n.tagName === 'LINK' && (n as HTMLLinkElement).rel === 'stylesheet'));

/**
 * The overlay window's document, opened on first use (design §7.5). It's a same-origin child of the shell
 * UI, so React renders into it directly and state stays shared: no sync needed.
 */
export function overlayDocument(): Document | null {
  if (!getHost()) return null;
  if (overlayWin && !overlayWin.closed) return overlayWin.document;
  const w = window.open('about:blank', OVERLAY_NAME);
  if (!w) return null;
  overlayWin = w;
  const doc = w.document;
  doc.title = OVERLAY_NAME;
  // Same look: every stylesheet the shell UI has now, and any it gets later (lazy chunks, dev reloads).
  for (const n of document.head.childNodes) if (isStyle(n)) doc.head.appendChild(doc.importNode(n, true));
  styleWatch?.disconnect();
  styleWatch = new MutationObserver((muts) => {
    for (const m of muts) for (const n of m.addedNodes) if (isStyle(n)) doc.head.appendChild(doc.importNode(n, true));
  });
  styleWatch.observe(document.head, { childList: true });
  // The window is see-through: only the overlays themselves draw.
  for (const el of [doc.documentElement, doc.body]) el.style.setProperty('background', 'transparent', 'important');
  doc.documentElement.classList.add(OVERLAY_NAME);
  sendRegions();
  return doc;
}

/** Floating UI that must stay above web views and native apps. Inline without the shell. */
export default function OverlayPortal({ children }: { children: ReactNode }) {
  const doc = overlayDocument();
  return doc ? createPortal(children, doc.body) : <>{children}</>;
}
