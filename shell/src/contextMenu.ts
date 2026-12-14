// The right-click menu in web views (Electron has none by default): what a browser offers for a link, an
// image, a text field, selected text, or the page itself.
import type { NavCommand } from '../../prototype/src/host/bridge';

export interface MenuParams {
  linkURL: string;
  srcURL: string;
  mediaType: string;
  selectionText: string;
  isEditable: boolean;
  editFlags: { canUndo: boolean; canRedo: boolean; canCut: boolean; canCopy: boolean; canPaste: boolean; canSelectAll: boolean };
}

export interface MenuActions {
  openInTab(url: string): void;
  openHere(url: string): void;
  copyText(text: string): void;
  copyImage(): void;
  saveImage(url: string): void;
  nav(cmd: NavCommand): void;
}

export type MenuItem =
  | { label: string; click: () => void; enabled?: boolean }
  | { label: string; role: 'undo' | 'redo' | 'cut' | 'copy' | 'paste' | 'selectAll'; enabled: boolean }
  | { type: 'separator' };

const isWeb = (url: string) => /^https?:\/\//i.test(url);
const separator: MenuItem = { type: 'separator' };

export function contextMenuItems(
  p: MenuParams,
  a: MenuActions,
  page: { tabs: boolean; canGoBack: boolean; canGoForward: boolean },
): MenuItem[] {
  const sections: MenuItem[][] = [];
  if (p.linkURL) {
    const link = p.linkURL;
    const s: MenuItem[] = [];
    if (isWeb(link)) {
      s.push(page.tabs ? { label: 'Open link in new tab', click: () => a.openInTab(link) } : { label: 'Open link', click: () => a.openHere(link) });
    }
    s.push({ label: 'Copy link address', click: () => a.copyText(link) });
    sections.push(s);
  }
  if (p.mediaType === 'image') {
    const s: MenuItem[] = [{ label: 'Copy image', click: () => a.copyImage() }];
    if (isWeb(p.srcURL) || p.srcURL.startsWith('data:image/')) s.push({ label: 'Save image', click: () => a.saveImage(p.srcURL) });
    sections.push(s);
  }
  const f = p.editFlags;
  if (p.isEditable) {
    sections.push([
      { label: 'Undo', role: 'undo', enabled: f.canUndo },
      { label: 'Redo', role: 'redo', enabled: f.canRedo },
      separator,
      { label: 'Cut', role: 'cut', enabled: f.canCut },
      { label: 'Copy', role: 'copy', enabled: f.canCopy },
      { label: 'Paste', role: 'paste', enabled: f.canPaste },
      separator,
      { label: 'Select all', role: 'selectAll', enabled: f.canSelectAll },
    ]);
  } else if (p.selectionText.trim()) {
    sections.push([{ label: 'Copy', role: 'copy', enabled: true }]);
  }
  if (sections.length === 0) {
    sections.push([
      { label: 'Back', click: () => a.nav({ type: 'back' }), enabled: page.canGoBack },
      { label: 'Forward', click: () => a.nav({ type: 'forward' }), enabled: page.canGoForward },
      { label: 'Reload', click: () => a.nav({ type: 'reload' }), enabled: true },
    ]);
  }
  return sections.flatMap((s, i) => (i > 0 ? [separator, ...s] : s));
}
