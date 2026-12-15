// The contract between the UI and the Electron shell (exposed as window.wos by the shell's preload).
// Types only: the UI runs without it in a plain browser and in tests.
import type { WorkspaceId } from '../config/schema';

export interface Rect { x: number; y: number; width: number; height: number }
export type TabsIn = 'pane' | 'workspace' | 'none';
export interface ViewSpec { id: string; workspace: WorkspaceId; url: string; rect: Rect; keepAwake: boolean; tabsIn: TabsIn }
export type NavCommand =
  | { type: 'go'; url: string } | { type: 'back' } | { type: 'forward' } | { type: 'reload' } | { type: 'stop' }
  | { type: 'zoom'; step: 1 | -1 | 0 } | { type: 'find'; text: string; forward: boolean } | { type: 'findStop' };
export interface ViewState { id: string; url: string; title: string; favicon: string | null; loading: boolean; canGoBack: boolean; canGoForward: boolean; asleep: boolean }
export type ViewEvent =
  | { type: 'state'; state: ViewState }
  | { type: 'newTab'; from: string; url: string }
  | { type: 'command'; id: string; command: 'focusAddress' | 'find' }
  | { type: 'snapshot'; id: string; dataUrl: string };
export type KeyFeedEvent = { kind: 'down' | 'up'; token: string } | { kind: 'wheel'; deltaY: number } | { kind: 'status'; connected: boolean };
export interface DesktopApp { id: string; name: string; icon: string | null; wmClass: string | null }
export interface LockedSet { desktop: string[]; wmClass: string[] }
export type Permission = 'media' | 'display-capture' | 'notifications' | 'geolocation';
export interface PermissionRequest { id: number; workspace: WorkspaceId; origin: string; permission: Permission }
/** A request a remembered Block refused without asking. */
export interface PermissionBlocked { workspace: WorkspaceId; origin: string; permission: Permission }
export interface WosBridge {
  config: { initial(): { local: unknown; error: string | null }; onLocal(cb: (local: unknown, error: string | null) => void): () => void };
  views: { show(spec: ViewSpec): void; hide(id: string): void; close(prefix: string): void; nav(id: string, cmd: NavCommand): void; freeze(on: boolean): void; onEvent(cb: (e: ViewEvent) => void): () => void };
  keys: { onEvent(cb: (e: KeyFeedEvent) => void): () => void };
  system: { setVolume(v: number): void; onVolume(cb: (v: number) => void): () => void; raise(): void; setUiScale(scale: number): void; setSleepAfterMin(min: number): void; setChromeOnly(hosts: string[]): void };
  apps: { list(): Promise<DesktopApp[]>; launch(id: string): void; openInChrome(ws: WorkspaceId, url: string): void; setLocked(set: LockedSet): void };
  overlay: { setRegions(rects: Rect[]): void; setFocusable(on: boolean): void };
  permissions: {
    onRequest(cb: (r: PermissionRequest) => void): () => void;
    answer(id: number, allow: boolean): void;
    onBlocked(cb: (b: PermissionBlocked) => void): () => void;
    /** Drops the remembered answer, so the site is asked again next time. */
    forget(workspace: WorkspaceId, origin: string, permission: Permission): void;
  };
  downloads: { onDone(cb: (d: { name: string; path: string }) => void): () => void; show(path: string): void; savePdf(name: string, html: string): void };
}

declare global {
  interface Window {
    wos?: WosBridge;
  }
}
