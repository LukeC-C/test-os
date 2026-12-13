import { useEffect, useState, type ReactNode } from 'react';
import { useAuthStore } from '../auth/authStore';
import { useConfig } from '../config/configStore';
import { useFreeze } from '../host/freeze';
import type { WorkspaceId } from '../config/schema';
import { useShellStore } from '../shell/store';
import BlurOverlay from '../ui/BlurOverlay';
import LoadingDots from '../ui/LoadingDots';

const CHECK_MS = 600;

/** Spec §6.2: on open, check sign-ins; on a failure, blur the Workspace and open a small browser to fix it. */
export default function PrereqGate({ workspaceId, children }: { workspaceId: WorkspaceId; children: ReactNode }) {
  const { system, workspaces } = useConfig();
  const passedBefore = useShellStore((s) => s.prereqPassed.includes(workspaceId));
  const signedOut = useAuthStore((s) => s.signedOut);
  const missing = workspaces[workspaceId].prereqs.find((p) => signedOut.includes(p));
  // Passing once is remembered, but a later sign-out of a required service blocks the Workspace again.
  const passed = passedBefore && missing === undefined;
  const [checking, setChecking] = useState(!passedBefore);

  useEffect(() => {
    if (!checking) return;
    const t = setTimeout(() => setChecking(false), CHECK_MS);
    return () => clearTimeout(t);
  }, [checking]);

  useEffect(() => {
    if (!passedBefore && !checking && missing === undefined) useShellStore.getState().markPrereqPassed(workspaceId);
  }, [passedBefore, checking, missing, workspaceId]);

  let overlay: ReactNode = null;
  if (!passed && checking) {
    overlay = <LoadingDots text="Checking sign-ins…" />;
  } else if (!passed && missing !== undefined) {
    const label = system.serviceLabels[missing] ?? missing;
    overlay = (
      <div className="mini-browser" role="dialog" aria-label={`Sign in to ${label}`}>
        <div className="mini-browser__chrome">
          <span className="mini-browser__dot" />
          <span className="mini-browser__dot" />
          <span className="mini-browser__dot" />
          <span className="mini-browser__url">{`https://${missing}.example/sign-in`}</span>
        </div>
        <div className="mini-browser__body">
          <h2>{label}</h2>
          <p>Your session expired. Sign in to continue. MFA codes are entered by you.</p>
          <button onClick={() => useAuthStore.getState().signIn(missing)}>Sign in</button>
        </div>
      </div>
    );
  }

  useFreeze(overlay !== null, true);

  return (
    <div className="prereq-gate">
      {children}
      {overlay && <BlurOverlay>{overlay}</BlurOverlay>}
    </div>
  );
}
