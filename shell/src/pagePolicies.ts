// What a Workspace session lets pages do (design §7.2): site permissions asked through the shell's prompt,
// screen share, and downloads. Installed on each persist:ws-* session the first time a view uses it.
import { BrowserWindow, desktopCapturer, shell, webContents as contentsOf, type Session, type WebContents } from 'electron';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { WorkspaceId } from '../../prototype/src/config/schema';
import type { Permission, PermissionRequest } from '../../prototype/src/host/bridge';
import { downloadDir, uniquePath } from './downloads';
import { PermissionStore, setCapturing } from './permissions';

const ASKED: readonly string[] = ['media', 'display-capture', 'notifications', 'geolocation'] satisfies Permission[];
const ALWAYS: readonly string[] = ['fullscreen', 'clipboard-sanitized-write'];
const isAsked = (p: string): p is Permission => ASKED.includes(p);
export const isAskedPermission = (p: unknown): p is Permission => typeof p === 'string' && isAsked(p);

function originOf(url: string): string {
  try {
    return new URL(url).origin;
  } catch {
    return url;
  }
}

const homeDownloads = (): string => path.join(os.homedir(), 'Downloads');

interface Pending { req: PermissionRequest; waiting: ((allow: boolean) => void)[] }

export class PagePolicies {
  private store: PermissionStore;
  private pending = new Map<number, Pending>();
  private seq = 1;
  private reserved = new Set<string>();
  /** Remembered Blocks already reported this run, so a page retrying in a loop toasts once. */
  private toldBlocked = new Set<string>();

  constructor(
    file: string,
    private send: (channel: string, payload: unknown) => void,
    private viewIdOf: (wc: WebContents | null | undefined) => string | undefined,
  ) {
    this.store = new PermissionStore(file);
  }

  prepare(ses: Session, ws: WorkspaceId): void {
    ses.setPermissionRequestHandler((wc, permission, callback, details) => {
      if (ALWAYS.includes(permission)) return callback(true);
      if (!isAsked(permission)) return callback(false);
      this.decide(ws, originOf(details.requestingUrl || wc.getURL()), permission, (allow) => {
        if (allow) this.markCapturing(wc, permission);
        callback(allow);
      });
    });
    ses.setPermissionCheckHandler((_wc, permission, origin) => {
      if (ALWAYS.includes(permission)) return true;
      return isAsked(permission) && this.store.decide(ws, originOf(origin), permission) === 'allow';
    });

    // Screen share: the whole primary screen once the site may capture it (best effort for calls, §6.5).
    ses.setDisplayMediaRequestHandler((request, callback) => {
      const wc = request.frame ? contentsOf.fromFrame(request.frame) : undefined;
      this.decide(ws, originOf(request.securityOrigin), 'display-capture', (allow) => {
        if (!allow) return callback(null);
        desktopCapturer.getSources({ types: ['screen'] }).then(
          ([screen]) => {
            if (!screen) return callback(null);
            this.markCapturing(wc, 'display-capture');
            callback({ video: screen });
          },
          () => callback(null),
        );
      });
    });

    // Downloads go straight to ~/Downloads (Work's to ~/Downloads/Work), never over an existing file.
    this.handleDownloads(ses, () => downloadDir(ws, os.homedir()));
  }

  /** The shell UI's own session: its exports (notes as Markdown or Word) go to ~/Downloads too. */
  prepareUi(ses: Session): void {
    this.handleDownloads(ses, homeDownloads);
  }

  /** A note exported as PDF: `html` printed in a hidden, script-free window, saved to ~/Downloads. */
  async savePdf(name: string, html: string): Promise<void> {
    const win = new BrowserWindow({ show: false, webPreferences: { partition: 'wos-print', sandbox: true, javascript: false } });
    try {
      await win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
      const pdf = await win.webContents.printToPDF({});
      const dir = homeDownloads();
      mkdirSync(dir, { recursive: true });
      const stem = path.basename(name.replace(/\\/g, '/')).replace(/\.pdf$/i, '') || 'export';
      const file = uniquePath(dir, `${stem}.pdf`, (p) => existsSync(p) || this.reserved.has(p));
      writeFileSync(file, pdf);
      this.send('wos:downloads:done', { name: path.basename(file), path: file });
    } finally {
      win.destroy();
    }
  }

  private handleDownloads(ses: Session, where: () => string): void {
    ses.on('will-download', (_ev, item) => {
      const dir = where();
      mkdirSync(dir, { recursive: true });
      const file = uniquePath(dir, item.getFilename(), (p) => existsSync(p) || this.reserved.has(p));
      this.reserved.add(file);
      item.setSavePath(file);
      item.once('done', (_e, state) => {
        this.reserved.delete(file);
        if (state === 'completed') this.send('wos:downloads:done', { name: path.basename(file), path: file });
      });
    });
  }

  /** The UI's answer to a prompt: remembered for the site in that Workspace. */
  answer(id: number, allow: boolean): void {
    const p = this.pending.get(id);
    if (!p) return;
    this.pending.delete(id);
    const { workspace, origin, permission } = p.req;
    this.store.remember(workspace, origin, permission, allow);
    for (const done of p.waiting) done(allow);
  }

  /** "Ask next time" from a Blocked toast: forget the answer, so the site is asked again. */
  forget(ws: WorkspaceId, origin: string, permission: Permission): void {
    this.store.forget(ws, origin, permission);
    this.toldBlocked.delete(`${ws} ${origin} ${permission}`);
  }

  /** The UI reloaded and lost its prompts: refuse what was waiting, without remembering it. */
  dropPending(): void {
    const waiting = [...this.pending.values()];
    this.pending.clear();
    for (const p of waiting) for (const done of p.waiting) done(false);
  }

  /** "Show in folder" from a download toast: only for files under ~/Downloads. */
  showInFolder(file: string): void {
    if (typeof file !== 'string') return;
    const root = path.join(os.homedir(), 'Downloads');
    const abs = path.resolve(file);
    if (abs.startsWith(root + path.sep)) shell.showItemInFolder(abs);
  }

  private decide(ws: WorkspaceId, origin: string, permission: Permission, done: (allow: boolean) => void): void {
    const d = this.store.decide(ws, origin, permission);
    if (d === 'allow') return done(true);
    if (d === 'deny') {
      const key = `${ws} ${origin} ${permission}`;
      if (!this.toldBlocked.has(key)) {
        this.toldBlocked.add(key);
        this.send('wos:permissions:blocked', { workspace: ws, origin, permission });
      }
      return done(false);
    }
    // A page asking again while its prompt is up joins the same prompt.
    for (const p of this.pending.values()) {
      if (p.req.workspace === ws && p.req.origin === origin && p.req.permission === permission) return void p.waiting.push(done);
    }
    const req: PermissionRequest = { id: this.seq++, workspace: ws, origin, permission };
    this.pending.set(req.id, { req, waiting: [done] });
    this.send('wos:permissions:request', req);
  }

  private markCapturing(wc: WebContents | null | undefined, permission: string): void {
    if (permission !== 'media' && permission !== 'display-capture') return;
    const id = this.viewIdOf(wc);
    if (id) setCapturing(id, true);
  }
}
