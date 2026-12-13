import { useLayoutEffect, useRef } from 'react';
import type { WorkspaceId } from '../config/schema';
import type { Rect, TabsIn } from './bridge';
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
  // While frozen the view is hidden and its last picture stands in the slot.
  return (
    <div className="web-pane" ref={slot} data-view-id={viewId}>
      {frozen && snapshot && (
        <img className={`web-pane__snapshot${blur ? ' web-pane__snapshot--blur' : ''}`} src={snapshot} alt="" draggable={false} />
      )}
    </div>
  );
}
