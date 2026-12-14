// Site permissions (design §7.2): camera, mic, screen share, notifications and location are asked through
// a shell prompt and remembered per site per Workspace, in userData/permissions.json.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import type { Permission } from '../../prototype/src/host/bridge';
import type { WorkspaceId } from '../../prototype/src/config/schema';

export type Decision = 'allow' | 'deny' | 'ask';

export class PermissionStore {
  private answers: Record<string, boolean> = {};

  constructor(private file: string) {
    try {
      const data: unknown = JSON.parse(readFileSync(file, 'utf8'));
      if (data && typeof data === 'object' && !Array.isArray(data)) {
        for (const [k, v] of Object.entries(data)) if (typeof v === 'boolean') this.answers[k] = v;
      }
    } catch {
      /* no file yet, or unreadable: ask again */
    }
  }

  private key(ws: WorkspaceId, origin: string, perm: Permission): string {
    return `${ws} ${origin} ${perm}`;
  }

  decide(ws: WorkspaceId, origin: string, perm: Permission): Decision {
    const v = this.answers[this.key(ws, origin, perm)];
    return v === undefined ? 'ask' : v ? 'allow' : 'deny';
  }

  remember(ws: WorkspaceId, origin: string, perm: Permission, allow: boolean): void {
    this.answers[this.key(ws, origin, perm)] = allow;
    this.save();
  }

  /** Drops a remembered answer: the site is asked again next time. */
  forget(ws: WorkspaceId, origin: string, perm: Permission): void {
    delete this.answers[this.key(ws, origin, perm)];
    this.save();
  }

  private save(): void {
    mkdirSync(dirname(this.file), { recursive: true });
    writeFileSync(this.file, JSON.stringify(this.answers, null, 2));
  }
}

// Views holding camera, mic or screen right now: they never sleep (design §7.4).
const capturing = new Set<string>();

export function setCapturing(viewId: string, on: boolean): void {
  if (on) capturing.add(viewId);
  else capturing.delete(viewId);
}

export function isCapturing(viewId: string): boolean {
  return capturing.has(viewId);
}
