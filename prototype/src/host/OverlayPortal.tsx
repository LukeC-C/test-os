import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { sendRegions } from './regions';
import { getHost } from './useHost';

export const OVERLAY_NAME = 'wos-overlay';

let overlayWin: Window | null = null;
let styleWatch: MutationObserver | null = null;

// By tag, not instanceof: the overlay's nodes belong to another window's realm.
const isStyle = (n: Node): n is HTMLElement =>
  n.nodeType === Node.ELEMENT_NODE &&
  ((n as Element).tagName === 'STYLE' || ((n as Element).tagName === 'LINK' && (n as HTMLLinkElement).rel === 'stylesheet'));

/**
 * The overlay window's document, opened on first use (design §7.5). It's a same-origin child of the shell
 * UI, so React renders into it directly and state stays shared: no sync needed.
 */
export function overlayDocument(): Document | null {
  if (!getHost()) return null;
  if (overlayWin && !overlayWin.closed) return overlayWin.document;
  // An empty URL opens about:blank the first time, and after a UI reload hands back the window that is
  // still open without navigating it (a URL would replace the document this is about to render into).
  const w = window.open('', OVERLAY_NAME);
  if (!w) return null;
  overlayWin = w;
  const doc = w.document;
  for (const n of [...doc.head.childNodes]) if (isStyle(n)) n.remove();
  doc.body.replaceChildren();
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
