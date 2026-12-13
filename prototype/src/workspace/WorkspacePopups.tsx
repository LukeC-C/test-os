import { useEffect, useRef } from 'react';
import { useOverlayRegion } from '../host/regions';
import { useAgentStore, type WorkspacePopup } from '../agents/agentStore';
import { useWorkspace } from '../config/configStore';
import type { WorkspaceId } from '../config/schema';
import { useShellStore } from '../shell/store';

const POPUP_MS = 8000;

function Popup({ p }: { p: WorkspacePopup }) {
  const agent = useWorkspace(p.workspaceId).agents.find((a) => a.id === p.agentId);
  const dismiss = () => useAgentStore.getState().dismissPopup(p.id);
  useEffect(() => {
    const t = setTimeout(() => useAgentStore.getState().dismissPopup(p.id), POPUP_MS);
    return () => clearTimeout(t);
  }, [p.id]);
  return (
    <div className="ws-popup">
      <span className="ws-popup__icon" aria-hidden="true">{agent?.icon ?? '•'}</span>
      <span className="ws-popup__text">{p.text}</span>
      <button className="ws-popup__dismiss" aria-label="Dismiss popup" onClick={dismiss}>
        ×
      </button>
    </div>
  );
}

/** Workspace-level agent popups, bottom right (e.g. School's email agent, spec §9.1). */
export default function WorkspacePopups({ workspaceId }: { workspaceId: WorkspaceId }) {
  const popups = useAgentStore((s) => s.popups).filter((p) => p.workspaceId === workspaceId);
  const raised = useShellStore((s) => s.musicVisible);
  const box = useRef<HTMLDivElement>(null);
  useOverlayRegion(box, popups.length > 0);
  if (popups.length === 0) return null;
  return (
    <div ref={box} className="ws-popups" data-raised={String(raised)}>
      {popups.map((p) => (
        <Popup key={p.id} p={p} />
      ))}
    </div>
  );
}
