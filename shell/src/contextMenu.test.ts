import { describe, expect, it, vi } from 'vitest';
import { contextMenuItems, type MenuParams } from './contextMenu';

const base: MenuParams = {
  linkURL: '', srcURL: '', mediaType: 'none', selectionText: '', isEditable: false,
  editFlags: { canUndo: false, canRedo: false, canCut: false, canCopy: false, canPaste: false, canSelectAll: false },
};
const actions = () => ({ openInTab: vi.fn(), openHere: vi.fn(), copyText: vi.fn(), copyImage: vi.fn(), saveImage: vi.fn(), nav: vi.fn() });
const labels = (items: ReturnType<typeof contextMenuItems>) => items.map((i) => ('label' in i ? i.label : '-'));
const click = (items: ReturnType<typeof contextMenuItems>, label: string) => {
  const item = items.find((i) => 'label' in i && i.label === label);
  if (!item || !('click' in item) || !item.click) throw new Error(`no ${label}`);
  item.click();
};

describe('contextMenuItems', () => {
  it('offers a link in a new tab where the pane has tabs, and copies its address', () => {
    const a = actions();
    const items = contextMenuItems({ ...base, linkURL: 'https://example.com/a' }, a, { tabs: true, canGoBack: false, canGoForward: false });
    expect(labels(items)).toEqual(['Open link in new tab', 'Copy link address']);
    click(items, 'Open link in new tab');
    expect(a.openInTab).toHaveBeenCalledWith('https://example.com/a');
    click(items, 'Copy link address');
    expect(a.copyText).toHaveBeenCalledWith('https://example.com/a');
  });

  it('opens a link in place where the pane has no tabs', () => {
    const a = actions();
    const items = contextMenuItems({ ...base, linkURL: 'https://example.com/a' }, a, { tabs: false, canGoBack: false, canGoForward: false });
    expect(labels(items)[0]).toBe('Open link');
    click(items, 'Open link');
    expect(a.openHere).toHaveBeenCalledWith('https://example.com/a');
  });

  it('never opens a non-web link, but still copies it', () => {
    const items = contextMenuItems({ ...base, linkURL: 'javascript:alert(1)' }, actions(), { tabs: true, canGoBack: false, canGoForward: false });
    expect(labels(items)).toEqual(['Copy link address']);
  });

  it('copies and saves an image', () => {
    const a = actions();
    const items = contextMenuItems({ ...base, mediaType: 'image', srcURL: 'https://example.com/i.png' }, a, { tabs: true, canGoBack: false, canGoForward: false });
    expect(labels(items)).toEqual(['Copy image', 'Save image']);
    click(items, 'Save image');
    expect(a.saveImage).toHaveBeenCalledWith('https://example.com/i.png');
  });

  it('gives a text field the edit items, enabled by what the page allows', () => {
    const items = contextMenuItems(
      { ...base, isEditable: true, editFlags: { ...base.editFlags, canPaste: true, canSelectAll: true } },
      actions(), { tabs: true, canGoBack: false, canGoForward: false },
    );
    expect(items.filter((i) => 'role' in i).map((i) => ('role' in i ? [i.role, i.enabled] : null))).toEqual([
      ['undo', false], ['redo', false], ['cut', false], ['copy', false], ['paste', true], ['selectAll', true],
    ]);
  });

  it('copies selected text', () => {
    const items = contextMenuItems({ ...base, selectionText: 'hello' }, actions(), { tabs: true, canGoBack: false, canGoForward: false });
    expect(items).toEqual([{ label: 'Copy', role: 'copy', enabled: true }]);
  });

  it('offers back, forward and reload on the page itself', () => {
    const a = actions();
    const items = contextMenuItems(base, a, { tabs: true, canGoBack: true, canGoForward: false });
    expect(labels(items)).toEqual(['Back', 'Forward', 'Reload']);
    expect(items.map((i) => ('enabled' in i ? i.enabled : undefined))).toEqual([true, false, true]);
    click(items, 'Reload');
    expect(a.nav).toHaveBeenCalledWith({ type: 'reload' });
  });
});
