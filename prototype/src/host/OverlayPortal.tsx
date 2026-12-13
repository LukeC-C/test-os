import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { sendRegions } from './regions';
import { getHost } from './useHost';

export const OVERLAY_NAME = 'wos-overlay';
/** The launcher's own floating window: unlike the overlay it can take the keyboard (shell overlay.ts). */
export const LAUNCHER_NAME = 'wos-launcher';

const wins = new Map<string, Window>();
const styleWatches = new Map<string, MutationObserver>();

// By tag, not instanceof: the overlay's nodes belong to another window's realm.
const isStyle = (n: Node): n is HTMLElement =>
  n.nodeType === Node.ELEMENT_NODE &&
  ((n as Element).tagName === 'STYLE' || ((n as Element).tagName === 'LINK' && (n as HTMLLinkElement).rel === 'stylesheet'));

/**
 * A floating window's document (the overlay, design §7.5, or the launcher), opened on first use. It's a
 * same-origin child of the shell UI, so React renders into it directly and state stays shared: no sync.
 */
export function overlayDocument(name = OVERLAY_NAME): Document | null {
  if (!getHost()) return null;
  const open = wins.get(name);
  if (open && !open.closed) return open.document;
  // An empty URL opens about:blank the first time, and after a UI reload hands back the window that is
  // still open without navigating it (a URL would replace the document this is about to render into).
  const w = window.open('', name);
  if (!w) return null;
  wins.set(name, w);
  const doc = w.document;
  for (const n of [...doc.head.childNodes]) if (isStyle(n)) n.remove();
  doc.body.replaceChildren();
  doc.title = name;
  // Same look: every stylesheet the shell UI has now, and any it gets later (lazy chunks, dev reloads).
  for (const n of document.head.childNodes) if (isStyle(n)) doc.head.appendChild(doc.importNode(n, true));
  styleWatches.get(name)?.disconnect();
  const styleWatch = new MutationObserver((muts) => {
    for (const m of muts) for (const n of m.addedNodes) if (isStyle(n)) doc.head.appendChild(doc.importNode(n, true));
  });
  styleWatch.observe(document.head, { childList: true });
  styleWatches.set(name, styleWatch);
  // The window is see-through: only the overlays themselves draw.
  for (const el of [doc.documentElement, doc.body]) el.style.setProperty('background', 'transparent', 'important');
  doc.documentElement.classList.add(name);
  if (name === OVERLAY_NAME) sendRegions();
  return doc;
}

/** Floating UI that must stay above web views and native apps. Inline without the shell. */
export default function OverlayPortal({ children, name = OVERLAY_NAME }: { children: ReactNode; name?: string }) {
  const doc = overlayDocument(name);
  return doc ? createPortal(children, doc.body) : <>{children}</>;
}
