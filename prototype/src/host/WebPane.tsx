import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { WorkspaceId } from '../config/schema';
import { toUrl } from './address';
import type { NavCommand, Rect, TabsIn, ViewState } from './bridge';
import { useFreezeStore } from './freeze';
import { getHost } from './useHost';
import { useWebStore } from './webStore';
import './host.css';

export interface WebPaneProps {
  viewId: string;
  workspace: WorkspaceId;
  url: string;
  keepAwake: boolean;
  tabsIn: TabsIn;
}

const sameRect = (a: Rect, b: Rect) => a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;

/**
 * A real web page in the shell: an empty slot whose rectangle the main process covers with a web view
 * (design §7.2). In a plain browser and in tests it's the old placeholder.
 */
export default function WebPane({ viewId, workspace, url, keepAwake, tabsIn }: WebPaneProps) {
  const host = getHost();
  const slot = useRef<HTMLDivElement>(null);
  const frozen = useFreezeStore((s) => s.frozen);
  const blur = useFreezeStore((s) => s.blur);
  const snapshot = useFreezeStore((s) => s.snapshots[viewId]);
  const asleep = useWebStore((s) => s.asleep[viewId] === true);
  const [live, setLive] = useState<ViewState | null>(null);
  const [addr, setAddr] = useState(() => useWebStore.getState().lastUrl[viewId] ?? url);
  const editing = useRef(false);
  const addrBox = useRef<HTMLInputElement>(null);
  const [find, setFind] = useState<{ open: boolean; text: string; focus: number }>({ open: false, text: '', focus: 0 });
  const findBox = useRef<HTMLInputElement>(null);

  useLayoutEffect(() => {
    const el = slot.current;
    if (!host || !el) return;
    // Reopen where this view was last; read once so later state events don't re-send the spec.
    const start = useWebStore.getState().lastUrl[viewId] ?? url;
    let last: Rect | null = null;
    const report = () => {
      const r = el.getBoundingClientRect();
      const rect = { x: Math.round(r.left), y: Math.round(r.top), width: Math.round(r.width), height: Math.round(r.height) };
      if (last && sameRect(last, rect)) return;
      last = rect;
      host.views.show({ id: viewId, workspace, url: start, rect, keepAwake, tabsIn });
    };
    report();
    const ro = new ResizeObserver(report);
    ro.observe(el);
    window.addEventListener('resize', report);
    const off = host.views.onEvent((e) => {
      if (e.type === 'state' && e.state.id === viewId) useWebStore.getState().applyState(e.state);
      if (e.type === 'snapshot' && e.id === viewId) useFreezeStore.getState().setSnapshot(viewId, e.dataUrl);
    });
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', report);
      off();
      host.views.hide(viewId);
    };
    // `url` is only the first page: a later change mustn't move a page the owner has navigated.
  }, [host, viewId, workspace, keepAwake, tabsIn]);

  // The controls follow the page; Ctrl+L and Ctrl+F pressed in the page arrive here as commands.
  useEffect(() => {
    if (!host) return;
    return host.views.onEvent((e) => {
      if (e.type === 'state' && e.state.id === viewId) {
        setLive(e.state);
        if (!editing.current) setAddr(e.state.url);
      }
      if (e.type === 'command' && e.id === viewId) {
        if (e.command === 'focusAddress') {
          addrBox.current?.focus();
          addrBox.current?.select();
        } else {
          setFind((f) => ({ ...f, open: true, focus: f.focus + 1 }));
        }
      }
    });
  }, [host, viewId]);

  useEffect(() => {
    if (find.open) {
      findBox.current?.focus();
      findBox.current?.select();
    }
  }, [find.open, find.focus]);

  if (!host) {
    return (
      <div className="browser__body">
        <div className="browser__placeholder">
          <div className="browser__site">{url}</div>
          <div>Live web view arrives with the Electron shell (Phase 2)</div>
        </div>
      </div>
    );
  }
  const nav = (cmd: NavCommand) => host.views.nav(viewId, cmd);
  const onAddrKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && addr.trim()) {
      nav({ type: 'go', url: toUrl(addr) });
      e.currentTarget.blur();
    } else if (e.key === 'Escape') {
      setAddr(live?.url ?? addr);
      e.currentTarget.blur();
    }
  };
  const closeFind = () => {
    nav({ type: 'findStop' });
    setFind((f) => ({ ...f, open: false }));
  };
  const onFindKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && find.text) nav({ type: 'find', text: find.text, forward: !e.shiftKey });
    else if (e.key === 'Escape') closeFind();
  };

  // While frozen the view is hidden and its last picture stands in the slot.
  return (
    <div className="web">
      <div className="web-controls">
        <button className="web-controls__btn" aria-label="Back" title="Back (Alt+Left)" disabled={!live?.canGoBack} onClick={() => nav({ type: 'back' })}>
          ←
        </button>
        <button className="web-controls__btn" aria-label="Forward" title="Forward (Alt+Right)" disabled={!live?.canGoForward} onClick={() => nav({ type: 'forward' })}>
          →
        </button>
        {live?.loading ? (
          <button className="web-controls__btn" aria-label="Stop" title="Stop" onClick={() => nav({ type: 'stop' })}>
            ✕
          </button>
        ) : (
          <button className="web-controls__btn" aria-label="Reload" title="Reload (Ctrl+R)" onClick={() => nav({ type: 'reload' })}>
            ↻
          </button>
        )}
        <input
          ref={addrBox}
          className="web-controls__address"
          aria-label="Address"
          placeholder="Search or enter address"
          spellCheck={false}
          value={addr}
          onChange={(e) => setAddr(e.target.value)}
          onKeyDown={onAddrKey}
          onFocus={(e) => {
            editing.current = true;
            e.currentTarget.select();
          }}
          onBlur={() => {
            editing.current = false;
          }}
        />
        <button
          className="web-controls__btn"
          aria-label="Open in Chrome"
          title="Open in Chrome"
          onClick={() => host.apps.openInChrome(workspace, live?.url || addr)}
        >
          ⧉
        </button>
        {live?.loading && <div className="web-controls__loading" role="progressbar" aria-label="Loading" />}
      </div>
      {find.open && (
        <div className="web-find">
          <input
            ref={findBox}
            type="search"
            className="web-find__box"
            aria-label="Find in page"
            placeholder="Find in page"
            value={find.text}
            onChange={(e) => setFind((f) => ({ ...f, text: e.target.value }))}
            onKeyDown={onFindKey}
          />
          <button className="web-controls__btn" aria-label="Close find bar" onClick={closeFind}>
            ✕
          </button>
        </div>
      )}
      <div className="web-pane" ref={slot} data-view-id={viewId}>
        {asleep && !(frozen && snapshot) && <div className="web-pane__sleeping">Sleeping</div>}
        {frozen && snapshot && (
          <img className={`web-pane__snapshot${blur ? ' web-pane__snapshot--blur' : ''}`} src={snapshot} alt="" draggable={false} />
        )}
      </div>
    </div>
  );
}
