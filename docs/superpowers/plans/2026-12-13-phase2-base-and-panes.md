# Phase 2 Steps 1–2 (VM Base and Real Browser Panes) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A rebuildable NixOS VM for VMware that boots straight into the Workspace OS shell. The shell is an Electron app with real websites in its panes, one signed-in session per Workspace, native apps under the same locks, and global shortcuts that work everywhere.

**Architecture:**
- **UI:** the existing React app in `prototype/` stays the UI. It talks to the host only through a typed `window.wos` bridge; without the bridge (plain browser, Vitest) it behaves exactly as today.
- **Shell:** a new Electron package in `shell/` owns the full-screen window, the web views (`WebContentsView`, session `persist:ws-<id>`), the same-origin overlay window, and system glue (volume, apps, KWin lock scripts). It also builds a small root daemon, `wos-keysd`, that reads raw keyboard and mouse input and feeds shortcut tokens to the shell.
- **OS:** a root `flake.nix` plus `os/` modules build the NixOS 26.11 VM: Plasma 6 on Wayland with SDDM auto sign-in, VMware guest tools, the shell as a systemd user service, and the keys daemon as a system service.

**Tech Stack:** Electron 45.4.1, TypeScript, esbuild, Vitest, Playwright's Electron support under Xvfb (dev machine only), React 19 + zustand (existing UI), NixOS 26.11 (flake, `buildNpmPackage`, disko CLI), KDE Plasma 6.8 / KWin scripting, PipeWire (`wpctl`), open-vm-tools.

**Spec:** `docs/superpowers/specs/2026-12-10-phase2-base-and-panes-design.md` (the design for this plan), with its parent `docs/superpowers/specs/2026-12-09-workspace-os-design.md` (v0.6). Read both.

## Global Constraints

**Layout and tools**
- The UI is in `prototype/`, the Electron shell and keys daemon in `shell/`, and the OS in `os/`. `flake.nix` and `flake.lock` sit at the **repo root**, so the flake can build `prototype/` and `shell/`.
- Node ≥ 22.
- Electron **45.4.1**: the npm `electron` devDependency in `shell/` is pinned exactly, and NixOS 26.11's `pkgs.electron` is 45.4.1. If the lock ever moves nixpkgs to another Electron, bump npm to match.
- nixpkgs comes from the single flake input `nixpkgs.url = "tarball+https://channels.nixos.org/nixos-26.11/nixexprs.tar.xz"`. `github:` inputs aren't reachable from the dev machine, so there are no other flake inputs.
- Flakes only see git-tracked files: `git add` new files before any `nix eval` or `nix build`.
- Nix commands need `--extra-experimental-features 'nix-command flakes'` on the dev machine. Task 1 step 1 writes that to `~/.config/nix/nix.conf` once.

**Repo and privacy**
- Public repo: no school, employer or service names, no real URLs, no Windows username in committed files.
- Real values live in `~/.config/workspace-os/local.json` on the VM. The `WOS_CONFIG_DIR` environment variable overrides the folder for tests and development.
- Commit messages end with the two trailer lines from the session's attribution instructions, never name a model, and are pushed only to `claude/cool-brahmagupta-7tem7g`.

**Values from the spec**
- **VM:**
  - user `wos`; 8 GB RAM, 4 vCPUs, 100 GB growable NVMe disk; UEFI; 3D acceleration on; audio in and out; USB 3;
  - shared folder named `Windows`, mounted at `/home/wos/Windows`;
  - VMware VM encryption on (documented, set in VMware's UI).
- **Sessions:** one per Workspace, `persist:ws-<workspaceId>`, all persistent, Work included.
- **Shell flags:** the shell always runs with `--ozone-platform=x11`.
- **Shell config defaults:** `demo: false` and `superKey: "Meta"`. The browser prototype keeps `demo: true` (in `system.json`).
- **Sleep:**
  - `sleepAfterMin` 10;
  - never sleep: visible views, views with `keepAwake` (email panes default `true`), audible views, and views granted camera, mic or screen share.
- **Downloads:** `~/Downloads`; Work's go to `~/Downloads/Work`.
- **Admin-tagged apps by default:** desktop ids `org.kde.konsole`, `org.kde.dolphin`, `systemsettings`. Untagged apps are Personal.
- **Chrome fallback:** `google-chrome-stable --ozone-platform=x11 --class=wos-chrome-<ws> --user-data-dir=$HOME/.local/share/workspace-os/chrome/<ws> <url>`.
- **Copy:**
  - agent-bar caption when demo is off: `Agents are offline until step 4`;
  - sample tag text: `sample`;
  - download toast: `Downloaded <name>`, with a `Show in folder` button.

**Tests**
- UI: `cd prototype && npm test`.
- Shell unit tests: `cd shell && npm test`.
- Shell end-to-end: `cd shell && npm run e2e` (builds, then runs Vitest under `xvfb-run -a` with Playwright's `_electron`). Load Playwright with `createRequire(import.meta.url)('playwright')`: it's preinstalled on the dev machine, so never install it.
- OS: `bash os/tests/eval.sh` (evaluation assertions) and the `nix build` commands named per task.

**Rulings carried from planning** (deviations from the design's wording, decided here)
- **The keys daemon replaces keyd.** A root daemon reads evdev and forwards only shortcut-relevant tokens. Reason: keyd's handling of modifier-only taps can't be verified off the VM and risks breaking Win-hold; the daemon reuses the tested shortcut engine and also covers Win+Ctrl+scroll over native windows.
- **No state sync for the overlay window.** It is a same-origin child window opened by the shell UI with `window.open`, and overlay components render into it through a React portal, so it shares the UI's stores directly.
- **`webApps` lives under `system`** (`system.webApps`) to reuse the existing override path.
- **Launching a running app** relies on the app's own single-instance behaviour; no focus-or-launch logic.
- **The flake is at the repo root**, not in `os/` (it builds `prototype/` and `shell/`).
- **Display scale** (design §6.5) is `system.uiScale`, applied as the zoom factor of the shell UI and overlay (Task 5).
- **Known gap:** Win+Ctrl+scroll over a native app also reaches that app, which may zoom its content. The daemon reads input but doesn't grab it.

## Review Focus

These are failure modes the spec implies but no feature test covers. Each line has a test in the named task.
1. **Keys daemon restarts or disconnects while Super is held.** No stuck Super, no phantom dial; the shell falls back to DOM keys until it reconnects. (Task 8)
2. **`local.json` missing, unreadable or invalid at boot.** The shell starts on defaults; an invalid file shows the config-error toast and keeps the last good config. (Task 3)
3. **A browser tab or Workspace closes.** No orphan web view stays drawn on screen, and its session isn't touched. (Task 4)
4. **The display size changes** (the VMware window is resized). The shell window, overlay window and every view follow the new size. (Task 5)
5. **The shell restarts during an active lock.** Native-app locks are re-applied at startup, not only when a lock changes. (Task 10)

---

## File structure

```
flake.nix  flake.lock                      # Task 1 (root flake)
os/
  README.md                                # install, update, undo; VMware setup
  install.sh                               # one-command installer (Task 1)
  vmware/workspace-os.vmx                  # VMware template (Task 1)
  hosts/vm/default.nix  hosts/vm/disk.nix  # VM host + disko layout (Task 1)
  modules/base.nix desktop.nix vmware.nix riskcheck.nix   # Task 1
  modules/shell.nix apps.nix update.nix    # Task 11
  pkgs/wos.nix  pkgs/lookandfeel/          # Task 11
  riskcheck/main.js  riskcheck/index.html  # Task 1
  tests/eval.sh                            # Tasks 1, 11
  ACCEPTANCE.md                            # Task 12
shell/
  package.json  tsconfig.json  build.mjs  vitest.config.ts  vitest.e2e.config.ts
  src/main.ts  preload.ts  protocol.ts  config.ts  views.ts  viewPolicy.ts  sleep.ts
  src/overlay.ts  keysFeed.ts  volume.ts  apps.ts  desktopEntry.ts  kwinLocks.ts
  src/chrome.ts  permissions.ts  downloads.ts  testHooks.ts
  src/keysd/evdev.ts  keysd/filter.ts  keysd/keysd.ts
  e2e/*.e2e.ts  e2e/fixtures/server.ts
prototype/src/
  host/bridge.ts  host/useHost.ts          # bridge types + accessors (Task 2)
  host/WebPane.tsx  host/webStore.ts       # Task 4
  host/OverlayPortal.tsx  host/regions.ts  host/freeze.ts   # Task 5
  host/Launcher.tsx  host/launcher.ts  host/PermissionPrompt.tsx   # Tasks 6, 9
  host/locks.ts                            # Task 10
  ui/SampleTag.tsx  config/demo.ts         # Task 3
```

---

### Task 1: Risk-check VM build

**Files:**
- Create: `flake.nix`, `flake.lock`, `os/hosts/vm/default.nix`, `os/hosts/vm/disk.nix`, `os/modules/{base,desktop,vmware,riskcheck}.nix`, `os/riskcheck/{main.js,index.html}`, `os/install.sh`, `os/vmware/workspace-os.vmx`, `os/README.md`, `os/tests/eval.sh`
- Modify: `README.md` (one line pointing to `os/README.md`)

**Interfaces:**
- Produces:
  - `nixosConfigurations.wos-riskcheck` (base + desktop + vmware + riskcheck modules);
  - modules `os/modules/{base,desktop,vmware}.nix`, reused by `wos-vm` in Task 11;
  - `install.sh <config-name> [disk]`;
  - `os/tests/eval.sh`, with helpers that later tasks extend:
    - `check HOST PATH JSON`: runs `nix eval --json ".#nixosConfigurations.$HOST.config.$PATH"` and fails unless the output equals `JSON`;
    - `checkContains HOST PATH TEXT`: runs `nix eval --raw` on the same path and fails unless the output contains `TEXT`.

- [ ] **Step 1: Enable flakes on the dev machine.** Append `experimental-features = nix-command flakes` to `~/.config/nix/nix.conf`.

- [ ] **Step 2: Write the failing evaluation test `os/tests/eval.sh`.** It defines the two helpers above, then:

```bash
check wos-riskcheck services.displayManager.autoLogin.user '"wos"'
check wos-riskcheck services.desktopManager.plasma6.enable true
check wos-riskcheck services.displayManager.sddm.wayland.enable true
check wos-riskcheck virtualisation.vmware.guest.enable true
check wos-riskcheck 'fileSystems."/home/wos/Windows".device' '".host:/Windows"'
check wos-riskcheck 'fileSystems."/".device' '"/dev/disk/by-label/nixos"'
check wos-riskcheck services.pipewire.enable true
```

- [ ] **Step 3: Run it and watch it fail.**
  - Run: `bash os/tests/eval.sh`
  - Expected: FAIL (no `flake.nix`).

- [ ] **Step 4: Write the flake and modules.**
  - `flake.nix`:
    - the single nixpkgs input from Global Constraints;
    - `nixosConfigurations.wos-riskcheck` for `x86_64-linux`;
    - an `allowUnfreePredicate` for `google-chrome`, `discord`, `steam`, `steam-unwrapped`, `steam-original` (used from Task 11).
  - `base.nix`:
    - systemd-boot on UEFI;
    - root and boot by label (`nixos` and `boot`);
    - user `wos` (`isNormalUser`, groups `wheel video audio`);
    - NetworkManager, PipeWire with Pulse compatibility, git;
    - time zone left at its default, for the owner to set.
  - `desktop.nix`:
    - `services.desktopManager.plasma6.enable`;
    - SDDM with Wayland;
    - `autoLogin` for `wos` with `defaultSession = "plasma"`.
  - `vmware.nix`:
    - `virtualisation.vmware.guest.enable`;
    - `programs.fuse.userAllowOther`;
    - the `/home/wos/Windows` mount: `device = ".host:/Windows"`, `fsType = "fuse./run/current-system/sw/bin/vmhgfs-fuse"`, options `umask=22 uid=1000 gid=100 allow_other auto_unmount nofail x-systemd.automount`.
  - `disk.nix`: a disko config with GPT on the `device` argument: a 512 MiB vfat ESP labelled `boot`, and the rest ext4 labelled `nixos`.
  - `riskcheck.nix`: installs `wos-riskcheck` (a `writeShellScriptBin` that runs `${pkgs.electron}/bin/electron --ozone-platform=x11 ${../riskcheck}`), plus an XDG autostart entry for it.
  - Run `nix flake lock` and commit the lock file.

- [ ] **Step 5: Write the risk-check app** (`os/riskcheck/main.js` + `index.html`, plain JS, no build step). It has one section per design §6.7 check:
  1. **Graphics:** KWin's OpenGL renderer, from `busctl --user call org.kde.KWin /KWin org.kde.KWin supportInformation` filtered to the `OpenGL renderer` line (`llvmpipe` means software rendering), plus `app.getGPUFeatureStatus()`.
  2. **Win key:** the last 10 `keydown`/`keyup` keys, so a held Win shows as `Meta`.
  3. **Clipboard:** a textarea for pasting, plus a "Copy test text" button.
  4. **Shared folder:** the first 10 names in `~/Windows`, or the error.
  5. **Sound and mic:** a 1 s tone button, and a live mic level from `getUserMedia({audio:true})`.
  6. **Webcam:** a camera preview, plus the list of video devices.
  7. **Sign-in:** buttons that open Google, Microsoft and a typed URL in a `BrowserWindow` on session `persist:riskcheck`, with the user agent set to Electron's default minus its ` Electron/…` and app-name tokens.

  A **Copy results** button puts a plain-text summary of every section on the clipboard.

- [ ] **Step 6: Write `install.sh`, the `.vmx` template and `os/README.md`.**
  - `install.sh`:
    - `set -euo pipefail`;
    - picks the only disk (`/dev/nvme0n1` or `/dev/sda`) unless one is given;
    - clones this repo first, with `nix-shell -p git --run "git clone -b ${WOS_BRANCH:-claude/cool-brahmagupta-7tem7g} <repo URL> /tmp/workspace-os"` (the script runs from a pipe, so it has no repo files of its own);
    - runs `nix --extra-experimental-features 'nix-command flakes' run --inputs-from /tmp/workspace-os nixpkgs#disko -- --mode destroy,format,mount /tmp/workspace-os/os/hosts/vm/disk.nix --argstr device $DISK`;
    - copies the clone to `/mnt/home/wos/workspace-os`;
    - runs `nixos-install --flake /mnt/home/wos/workspace-os#$CONFIG --no-root-passwd`;
    - sets the `wos` password with `nixos-enter -- passwd wos`;
    - chowns the clone to uid 1000.
  - The `.vmx` template has the VM values from Global Constraints, with the shared folder's host path set to the placeholder `C:\Users\YOUR_NAME`.
  - `README.md` covers:
    - creating the VM from the template;
    - turning on VM encryption;
    - booting the NixOS 26.11 minimal ISO;
    - the one install command (`curl -L <raw install.sh URL> | sudo bash -s wos-riskcheck`);
    - update and undo (the boot menu, and `nixos-rebuild switch --rollback`).

- [ ] **Step 7: Run the checks.**
  - Run: `git add -A flake.nix flake.lock os README.md && bash os/tests/eval.sh && nix build .#nixosConfigurations.wos-riskcheck.config.system.build.toplevel --no-link && nix shell --inputs-from . nixpkgs#shellcheck -c shellcheck os/install.sh`
  - Expected: all checks print `ok`, the build succeeds, and shellcheck is clean.

- [ ] **Step 8: Smoke-test the risk-check app under Xvfb.**
  - Run: `xvfb-run -a node -e "…"`, a short Playwright `_electron.launch` of `os/riskcheck/main.js` with `--no-sandbox`.
  - It asserts the seven section headings and that there are no console errors.
  - Expected: PASS.

- [ ] **Step 9: Commit, push, and hand the risk check to the owner.**

```bash
git add flake.nix flake.lock os README.md
git commit -m "feat(os): NixOS risk-check VM build"
```
  Push, then ask the owner to run the risk check and paste back the **Copy results** text.
  - **Continue with Task 2 while waiting.**
  - The results land in Task 12.

---

### Task 2: Shell scaffold and the host bridge

**Files:**
- Create: `shell/{package.json,tsconfig.json,build.mjs,vitest.config.ts,vitest.e2e.config.ts}`, `shell/src/{main.ts,preload.ts,protocol.ts,testHooks.ts}`, `shell/src/protocol.test.ts`, `shell/e2e/boot.e2e.ts`, `prototype/src/host/{bridge.ts,useHost.ts}`, `prototype/src/host/useHost.test.ts`, `prototype/src/test/fakeBridge.ts`
- Modify: `.gitignore` (add `shell/dist/`, `shell/node_modules/`)

**Interfaces:**
- Produces `prototype/src/host/bridge.ts`: the complete bridge contract. Later tasks implement parts of it, but the types are fixed here.

```ts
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
export interface WosBridge {
  config: { initial(): { local: unknown; error: string | null }; onLocal(cb: (local: unknown, error: string | null) => void): () => void };
  views: { show(spec: ViewSpec): void; hide(id: string): void; close(prefix: string): void; nav(id: string, cmd: NavCommand): void; freeze(on: boolean): void; onEvent(cb: (e: ViewEvent) => void): () => void };
  keys: { onEvent(cb: (e: KeyFeedEvent) => void): () => void };
  system: { setVolume(v: number): void; onVolume(cb: (v: number) => void): () => void; raise(): void; setUiScale(scale: number): void };
  apps: { list(): Promise<DesktopApp[]>; launch(id: string): void; openInChrome(ws: WorkspaceId, url: string): void; setLocked(set: LockedSet): void };
  overlay: { setRegions(rects: Rect[]): void; setFocusable(on: boolean): void };
  permissions: { onRequest(cb: (r: PermissionRequest) => void): () => void; answer(id: number, allow: boolean): void };
  downloads: { onDone(cb: (d: { name: string; path: string }) => void): () => void; show(path: string): void };
}
```

- Produces in `useHost.ts`:
  - `getHost(): WosBridge | null` (`window.wos ?? null`);
  - `isShell(): boolean`.
- Produces in `shell/src/main.ts`:
  - the full-screen `BaseWindow` titled `Workspace OS`;
  - the shell UI `WebContentsView` (preload = `dist/preload.js`, `contextIsolation`, `sandbox: true`), loaded from `app://shell/index.html`, or from `WOS_UI_URL` when that's set.
  - `shell/package.json` has `"name": "workspace-os"`, so the window class KWin sees is `workspace-os` (Tasks 10 and 11 match on it).
  - it logs `wos: ui ready` once the shell UI finishes loading (Task 11's smoke test looks for it).
- Produces in `protocol.ts`: `registerAppProtocol(uiDir: string): void`, serving `app://shell/*` from `WOS_UI_DIR` (default `../prototype/dist`), with path traversal refused. It's registered on the default session only, so web views (which use `persist:ws-*` sessions) can't load the shell UI (design §7.6).
- Produces in `testHooks.ts`: `exposeTestHooks(api: object): void`, which sets `globalThis.__wos` only when `WOS_TEST=1`.

- [ ] **Step 1: Write the failing UI test.** In `useHost.test.ts`:

```ts
it('getHost is null without the bridge and returns it when present', () => {
  expect(getHost()).toBeNull(); expect(isShell()).toBe(false);
  (window as any).wos = fakeBridge(); expect(isShell()).toBe(true); delete (window as any).wos;
});
```
  `fakeBridge()` lives in `prototype/src/test/fakeBridge.ts`. It returns a `WosBridge` whose methods record calls in arrays and whose `on*` methods keep their listeners, with an `emit` helper per channel. Later tasks reuse it.

- [ ] **Step 2: Write the failing protocol unit test** (`shell/src/protocol.test.ts`). `resolveAppPath(uiDir, 'app://shell/assets/a.js')` returns `<uiDir>/assets/a.js`; `app://shell/../etc/passwd` returns `null`; `app://shell/` maps to `index.html`.

- [ ] **Step 3: Write the failing boot e2e test** (`shell/e2e/boot.e2e.ts`). Launch with `WOS_TEST=1`, `WOS_CONFIG_DIR=<tmp>` and `WOS_UI_DIR=../prototype/dist`, then assert:
  - the first window's title is `Workspace OS`;
  - the shell UI shows `[data-testid="shell"]` and the Home clock;
  - `window.wos` exists in the shell UI;
  - no console errors.

- [ ] **Step 4: Run all three and watch them fail.**
  - Run: `cd prototype && npx vitest run src/host` then `cd ../shell && npm install && npm test && npm run e2e`
  - Expected: FAIL (modules missing).

- [ ] **Step 5: Implement.**
  - `shell/package.json` scripts:
    - `build`: `npm --prefix ../prototype run build && node build.mjs`
    - `test`: `vitest run`
    - `e2e`: `npm run build && xvfb-run -a vitest run -c vitest.e2e.config.ts`
    - `dev`: `npm run build && electron --ozone-platform=x11 dist/main.js`
  - `build.mjs` uses esbuild to bundle `src/main.ts` (cjs, platform node, external `electron`), `src/preload.ts` (cjs) and `src/keysd/keysd.ts` (cjs) into `dist/`.
  - The preload implements every bridge method over `ipcRenderer` on `wos:<area>:<method>` channels. Main handlers for later tasks start as no-ops that log once.
  - `--ozone-platform=x11` is always passed on the command line (the `dev` script here, the Nix wrapper in Task 11): Chromium reads it before `main.ts` runs, so code can't set it.

- [ ] **Step 6: Run the tests and watch them pass.**
  - Run: the commands from Step 4.
  - Expected: PASS, and the prototype suite stays green (`npm test` in `prototype`).

- [ ] **Step 7: Commit.** `git add shell prototype/src/host prototype/src/test/fakeBridge.ts .gitignore && git commit -m "feat(shell): Electron scaffold, app:// protocol, host bridge"`

---

### Task 3: Runtime config and the demo switch

**Files:**
- Create: `shell/src/config.ts`, `shell/src/config.test.ts`, `prototype/src/host/shellDefaults.ts`, `prototype/src/config/demo.ts`, `prototype/src/ui/SampleTag.tsx`, `prototype/src/config/demo.test.tsx`
- Modify:
  - config: `prototype/src/config/{schema.ts,load.ts,system.json}`;
  - app entry: `prototype/src/App.tsx`;
  - agent and admin UI: `prototype/src/agents/AgentBar.tsx`, `prototype/src/admin/UsageRing.tsx`, `prototype/src/panes/{AdminConsole,CalendarPane,NotesPane,WorkTabsPane}.tsx`;
  - other UI: `prototype/src/music/MusicOverlay.tsx`, `prototype/src/tabs/{TerminalTab,FilesTab}.tsx`.

**Interfaces:**
- Consumes: `WosBridge.config` (Task 2).
- Produces schema additions:
  - pane node: `url?: string`, `keepAwake?: boolean`;
  - system: `demo: boolean`, `sleepAfterMin: number` (int ≥ 1), `uiScale: number` (0.5–3), `defaultAppTags: Record<string, WorkspaceId>`, `webApps: { id: string; name: string; url: string; workspace: WorkspaceId }[]`.
  - `system.json` gets `"demo": true, "sleepAfterMin": 10, "uiScale": 1, "defaultAppTags": {"org.kde.konsole":"admin","org.kde.dolphin":"admin","systemsettings":"admin"}, "webApps": [{"id":"gmail","name":"Gmail","url":"https://mail.google.com","workspace":"personal"}]`.
- Produces in `shell/src/config.ts`:
  - `configDir(): string` (`WOS_CONFIG_DIR` or `~/.config/workspace-os`);
  - `readLocal(dir: string): { local: unknown; error: string | null }` (a missing file gives `{local: null, error: null}`);
  - `watchLocal(dir, cb): () => void`, debounced 150 ms.
- Produces in `prototype/src/host/shellDefaults.ts`: `SHELL_DEFAULTS = { system: { demo: false, superKey: 'Meta' } }`, applied by the UI under `local.json` whenever a host is present.
- Produces in `demo.ts`:
  - `useDemo(): boolean`;
  - `clearSeedsOnce(): void`, which empties the todo, ideas, products, notes and calendar stores once (flag `wos.seeds.cleared`) when demo is off.
- Produces `<SampleTag />`: renders `<span class="sample-tag">sample</span>` only when demo is off.

- [ ] **Step 1: Write the failing shell tests** (`config.test.ts`):
  - a missing file gives `{local:null,error:null}`;
  - valid JSON is returned;
  - invalid JSON gives `error` matching `/local.json/`;
  - `watchLocal` fires once for two writes within 100 ms.

- [ ] **Step 2: Write the failing UI tests** (`demo.test.tsx`):
  - with `system.demo=false` from a fake bridge's `config.initial()` plus `SHELL_DEFAULTS`, App doesn't start the mock runtime: after 60 s of fake timers there are no bubbles and `useAgentStore.getState().chats` is empty;
  - the agent bar shows `Agents are offline until step 4`;
  - `MusicOverlay` renders a `sample` tag;
  - `clearSeedsOnce()` empties the todos and keeps the user's todos added afterwards, and it never clears again after a reload;
  - with the default config (demo on) nothing changes, and the existing suite still passes;
  - `bridge.config.onLocal` with invalid config (an error string) shows the `Config error, keeping the last good config` toast (Review Focus 2).

- [ ] **Step 3: Run and watch them fail.**
  - Run: `cd shell && npx vitest run src/config.test.ts` and `cd prototype && npx vitest run src/config/demo.test.tsx`
  - Expected: FAIL.

- [ ] **Step 4: Implement.**
  - `load.ts`: with a host, apply `applyLocalOverrides(applyLocalOverrides(defaultRaw(), SHELL_DEFAULTS), local)` from `config.initial()` synchronously before the first render. Re-apply on `onLocal`; an `error` from the shell goes to the config store's error path. Without a host, it works exactly as today.
  - `App.tsx` starts `startMockRuntime` only when demo is on, and calls `clearSeedsOnce()` when it's off.
  - When demo is off, `NotesPane` shows no class list and the line `Classes appear once agents are live (step 4)`.
  - The sample tag goes on: music overlay, Calendar view, usage ring, Admin logs, the Work project tab, the Terminal tab and the Files tab.

- [ ] **Step 5: Run the tests and watch them pass.** Run the Step 3 commands plus the full `prototype` suite. Expected: PASS.

- [ ] **Step 6: Commit.** `git commit -m "feat: runtime local.json and demo switch"`

---

### Task 4: Web views core

**Files:**
- Create: `shell/src/{views.ts,viewPolicy.ts}`, `shell/src/viewPolicy.test.ts`, `shell/e2e/views.e2e.ts`, `shell/e2e/fixtures/server.ts`, `prototype/src/host/{WebPane.tsx,webStore.ts}`, `prototype/src/host/WebPane.test.tsx`
- Modify: `prototype/src/panes/{BrowserPane,WorkTabsPane,EmailPane}.tsx`, `prototype/src/shell/store.ts` (`closeTab` and `closeWorkspace` close views), `prototype/src/workspace/TopBar.tsx` (Send to agent)

**Interfaces:**
- Consumes: `WosBridge.views`, `ViewSpec`, `ViewEvent` (Task 2); pane `url`, `keepAwake` (Task 3).
- Produces in `viewPolicy.ts`:
  - `partitionFor(ws: WorkspaceId): string` (`persist:ws-${ws}`);
  - `chromeUserAgent(electronUA: string): string`;
  - `viewIdFor(ws, paneId, tabId?)`: `${ws}:${paneId}` or `${ws}:${paneId}:${tabId}`, and `${ws}:tab:${tabId}` for Workspace tabs.
- Produces in `views.ts`: `class ViewManager`, constructed with `(win: BaseWindow, send: (e: ViewEvent) => void)`, with methods:
  - `show(spec)`: create the view if needed, set bounds, make it visible, raise it above the shell UI;
  - `hide(id)`;
  - `close(prefix)`: close every view whose id starts with `prefix`;
  - `nav(id, cmd)`;
  - `list(): {id; visible; bounds; partition; url}[]` (exposed via `__wos` for tests).
  - Every view has `sandbox: true`, `contextIsolation: true`, no preload, and the Chrome user agent. It emits `state` events on navigation, title, favicon and loading changes.
- Produces `useWebStore` (persisted `wos.web`):
  - `lastUrl: Record<string,string>` and `titles: Record<string,string>`, both keyed by view id and updated from `state` events;
  - `paneTabs: Record<string,{tabs:{id:string;url:string;title:string}[];active:string}>`;
  - setters `setLastUrl(id, url)` and `setPaneTabs(key, value)`.
- Produces `<WebPane viewId workspace url keepAwake tabsIn />`:
  - with a host: an empty slot that reports its rectangle (ResizeObserver plus window resize, integers, sent only on change), calls `views.hide(viewId)` on unmount, and uses `lastUrl[viewId] ?? url`;
  - without a host: today's placeholder text.

- [ ] **Step 1: Write the failing policy tests.**
  - `partitionFor('work')` is `persist:ws-work`.
  - `chromeUserAgent('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) workspace-os/0.1.0 Chrome/140.0.0.0 Electron/45.4.1 Safari/537.36')` returns the same string without ` workspace-os/0.1.0` and ` Electron/45.4.1`.
  - `viewIdFor('school','browser','t1')` is `school:browser:t1`.

- [ ] **Step 2: Write the failing UI tests** (`WebPane.test.tsx`, fake bridge, mocked `getBoundingClientRect`):
  - mounted as `<WebPane viewId="school:browser:t1" workspace="school" url="https://a.test" keepAwake={false} tabsIn="pane" />` over a 10,20,300×200 box, it calls `show` with exactly `{id:'school:browser:t1', workspace:'school', url:'https://a.test', rect:{x:10,y:20,width:300,height:200}, keepAwake:false, tabsIn:'pane'}`;
  - it calls `show` again after a resize, and not when the rectangle is unchanged;
  - it calls `hide` on unmount;
  - a `state` event updates `lastUrl`, and remounting uses it;
  - without a host, the placeholder text `Live web view arrives with the Electron shell (Phase 2)` still renders;
  - `closeTab(ws, id)` calls `views.close('<ws>:tab:<id>')`, and `closeWorkspace(ws)` calls `views.close('<ws>:')` (Review Focus 3);
  - the TopBar's **Send to agent** on a browser tab sends that view's current `titles` and `lastUrl` entries to `sendToAgent` (design §7.2), falling back to the tab's own title and `params.url` without a host.

- [ ] **Step 3: Write the failing e2e test** (`views.e2e.ts`). A local HTTP fixture server serves `/a` (which sets cookie `k=1`) and `/b`. Configure via `local.json`: School's browser pane `url` is `<fixture>/a`, Design's is `<fixture>/b`.
  - Opening School puts a view whose bounds equal the `.pane[data-pane-id="browser"]` rectangle within ±1 px.
  - `session.fromPartition('persist:ws-school')` has cookie `k`, and `persist:ws-design` doesn't.
  - Switching to Design hides School's view.
  - Closing a School browser tab leaves no view with that id in `__wos.views.list()` (Review Focus 3).
  - After a full app restart with the same user data folder, the cookie is still there and the pane reopens at its last URL.
  - A view told to load `app://shell/index.html` fails to load it, and its page has no `window.wos` (design §7.6).

- [ ] **Step 4: Run and watch them fail.**
  - Run: `cd shell && npx vitest run src/viewPolicy.test.ts && npm run e2e -- views` and `cd prototype && npx vitest run src/host`
  - Expected: FAIL.

- [ ] **Step 5: Implement.**
  - `BrowserPane`:
    - each in-pane tab is a `WebPane` with id `viewIdFor(ws, paneId, tabId)`, `tabsIn: 'pane'`;
    - the tab list comes from `paneTabs`;
    - tab titles come from `state` events.
  - `BrowserTab`: a `WebPane` with id `${ws}:tab:${tab.id}`, and `tabsIn` set to `'workspace'` if the Workspace's `allowNewTabs` is on, otherwise `'none'`.
  - `WorkTabsPane`'s Browser tab: a `WebPane` with `tabsIn: 'none'`.
  - `EmailPane`:
    - with a host and a `url`: a `WebPane` with `keepAwake` defaulting to `true`;
    - with a host and no `url`: `Set the work email address in local.json`;
    - without a host: the mock inbox, as today.

- [ ] **Step 6: Run the tests and watch them pass.** Run the Step 4 commands. Expected: PASS, and both full suites stay green.

- [ ] **Step 7: Commit.** `git commit -m "feat(shell): real web views with per-Workspace sessions"`

---

### Task 5: Overlay window and modal freeze

**Files:**
- Create: `shell/src/overlay.ts`, `shell/e2e/overlay.e2e.ts`, `prototype/src/host/{OverlayPortal.tsx,regions.ts,freeze.ts}`, `prototype/src/host/overlay.test.tsx`
- Modify:
  - the shell UI: `prototype/src/shell/Shell.tsx`, `prototype/src/workspace/{WorkspaceView,PrereqGate}.tsx`;
  - modal states: `prototype/src/locks/LockMenu.tsx`, `prototype/src/ui/ContextMenu.tsx`, `prototype/src/shopping/ReadingOverlay.tsx`;
  - tooltips: `prototype/src/ui/Tooltip.tsx`;
  - `prototype/src/host/WebPane.tsx` (snapshots), `shell/src/{main.ts,views.ts}` (freeze, UI scale).

**Interfaces:**
- Consumes: `WosBridge.overlay`, `views.freeze`, `ViewEvent.snapshot`.
- Produces `<OverlayPortal>{children}</OverlayPortal>`.
  - With a host: on first use it opens `window.open('about:blank', 'wos-overlay')`, sets the child's `document.title` to `wos-overlay`, copies the shell UI's style and link tags into it, and renders children with `createPortal` into that window's body.
  - Without a host: it renders children inline.
- Produces in `regions.ts`:
  - `useOverlayRegion(ref)`, which registers an element's box;
  - `collectRegions(): Rect[]`, sent with `overlay.setRegions` on every change (an empty list when no overlay is shown).
- Produces in `freeze.ts`:
  - `useFreeze(active: boolean, blur?: boolean)`, reference-counted;
  - `useFreezeStore` `{ frozen: boolean; blur: boolean; snapshots: Record<string,string> }`.
  - While frozen, `WebPane` shows `<img src=snapshot>` (CSS blur when `blur`).
- Produces in `shell/src/overlay.ts`:
  - `overlayWindowOptions(display: Electron.Rectangle)`: frameless, transparent, `alwaysOnTop: 'screen-saver'`, `focusable: false`, `skipTaskbar`, title `wos-overlay`, bounds = the primary display;
  - `setRegions(win, rects)`, which calls `win.setShape(rects)`.
  - The shell UI's `setWindowOpenHandler` allows only frame name `wos-overlay` and denies everything else. On `screen` `display-metrics-changed`, the shell window and overlay window take the primary display's new bounds.
- **UI scale** (design §6.5, "the scale factor is in config"): with a host, the UI calls `system.setUiScale(system.uiScale)` at boot and on every config change. Main sets that zoom factor on the shell UI and the overlay, and multiplies every rectangle it receives (view bounds, overlay regions) by it, because the UI measures in CSS pixels.
- **Tooltips:** `Tooltip`'s bubble renders through `OverlayPortal` at fixed coordinates taken from its trigger's box, so tooltips that overlap a pane stay visible (design §7.5).

- [ ] **Step 1: Write the failing UI tests** (`overlay.test.tsx`).
  - Without a host, `MusicOverlay`, `Toasts`, `VolumeHud` and `WorkspacePopups` render inline as before.
  - With a fake host whose `window.open` returns a jsdom document:
    - those components render into that document;
    - clicking a music control inside it still updates `useMusicStore`;
    - `setRegions` receives one rect while the music overlay is visible, and `[]` after it hides.
  - Opening the lock menu calls `views.freeze(true)` once, and closing it calls `freeze(false)`.
  - The prereq failure blur freezes with `blur: true`.
  - With a host, hovering the TopBar's lock button renders its tooltip into the overlay document.
  - With `system.uiScale` 1.25 in the config, `system.setUiScale` is called with `1.25`.

- [ ] **Step 2: Write the failing e2e test** (`overlay.e2e.ts`).
  - After the shell UI starts, exactly one window titled `wos-overlay` exists and is always-on-top.
  - With no overlay shown, the recorded `setShape` argument (via `__wos`) is `[]`.
  - Toggling music makes it a single rect at the bottom right.
  - Opening the lock menu over School hides School's views and shows snapshot images in their slots.
  - **Review Focus 4:** `win.setBounds` to 1280×720 then 1600×900 leaves the views matching their pane rectangles, and the overlay window matching the display.
  - With `"uiScale": 1.25` in `local.json`, School's view bounds equal its pane rectangle × 1.25 (±1 px).

- [ ] **Step 3: Run and watch them fail.**
  - Run: `cd prototype && npx vitest run src/host/overlay.test.tsx` and `cd shell && npm run e2e -- overlay`
  - Expected: FAIL.

- [ ] **Step 4: Implement.**
  - `Shell.tsx` and `WorkspaceView.tsx` wrap `MusicOverlay`, `VolumeHud`, `Toasts` and `WorkspacePopups` in `OverlayPortal`.
  - The `Dial` and `NotificationStack` (Home only) stay in the shell UI.
  - `LockMenu`, open `ContextMenu`s and `ReadingOverlay` call `useFreeze(true)`. `PrereqGate`'s overlay calls `useFreeze(true, true)`.
  - `Tooltip` and the UI scale as in the Interfaces block.
  - Main handles `views.freeze(true)` by running `capturePage()` on every visible view, sending `snapshot` events, then hiding those views. `freeze(false)` shows them again.

- [ ] **Step 5: Run the tests and watch them pass.** Run the Step 3 commands plus both full suites. Expected: PASS.

- [ ] **Step 6: Commit.** `git commit -m "feat(shell): overlay window and freeze-to-snapshot for modal states"`

---

### Task 6: Browser controls and page policies

**Files:**
- Create: `shell/src/{permissions.ts,downloads.ts}`, `shell/src/{permissions,downloads}.test.ts`, `shell/e2e/browser.e2e.ts`, `prototype/src/host/PermissionPrompt.tsx`, `prototype/src/host/browserControls.test.tsx`
- Modify: `shell/src/{viewPolicy.ts,views.ts,main.ts}`, `prototype/src/host/WebPane.tsx`, `prototype/src/ui/toastStore.ts` (an optional action), `prototype/src/ui/Toasts.tsx`

**Interfaces:**
- Consumes: Tasks 2, 4 and 5.
- Produces in `viewPolicy.ts`:
  - `newWindowAction(d: { url: string; disposition: string; features: string }, tabsIn: TabsIn): 'popup' | 'tab' | 'same'`. It returns `popup` when `features` contains `width=` or `height=`, or the disposition is `new-window`; otherwise `tab` when `tabsIn !== 'none'`, else `same`.
  - `paneKey(input: { key: string; control: boolean; alt: boolean; shift: boolean }): NavCommand | 'focusAddress' | 'find' | null`:
    - Ctrl+L → `focusAddress`;
    - Ctrl+R → reload;
    - Alt+ArrowLeft / Alt+ArrowRight → back / forward;
    - Ctrl+F → `find`;
    - Ctrl+= or Ctrl++ → zoom 1;
    - Ctrl+- → zoom -1;
    - Ctrl+0 → zoom 0.
- Produces in `permissions.ts`:
  - `class PermissionStore(file: string)` with `decide(ws, origin, perm): 'allow' | 'deny' | 'ask'` and `remember(ws, origin, perm, allow)`, persisted to `userData/permissions.json`;
  - `isCapturing(viewId): boolean`, true while a view holds a granted `media` or `display-capture` permission.
- Produces in `downloads.ts`:
  - `downloadDir(ws: WorkspaceId, home: string): string` (`~/Downloads`, or `~/Downloads/Work` for Work);
  - `uniquePath(dir, name, exists: (p) => boolean): string` (`a.pdf`, then `a (1).pdf`, …).
- Toasts gain an optional `{ action?: { label: string; run(): void } }`.

- [ ] **Step 1: Write the failing shell unit tests.**
  - `newWindowAction` cases: `{features:'width=500,height=600'}` → `popup`; `{disposition:'foreground-tab'}` with `pane` → `tab`; with `none` → `same`.
  - `paneKey` cases for each key above, and Ctrl+Shift+L → `null`.
  - `PermissionStore`: an unknown decision gives `ask`; after `remember('school','https://a.test','media',true)` → `allow`, and it's still `allow` in a new instance reading the same file; Work and School are kept separate.
  - `downloadDir('work','/home/wos')` is `/home/wos/Downloads/Work`.
  - `uniquePath` gives `a (2).pdf` when `a.pdf` and `a (1).pdf` exist.

- [ ] **Step 2: Write the failing UI tests** (`browserControls.test.tsx`).
  - Back, forward and reload buttons call `views.nav` with the matching command; they're disabled from `canGoBack` / `canGoForward`.
  - Enter in the address bar sends `{type:'go', url}`. Text without a scheme and with a dot gets `https://`; other text becomes a search, `https://duckduckgo.com/?q=<encoded>`.
  - A `command: 'find'` event shows the find bar focused, and Escape sends `findStop`.
  - A `newTab` event adds an in-pane tab (`tabsIn: 'pane'`) or opens a Workspace browser tab (`'workspace'`).
  - The "Open in Chrome" button calls `apps.openInChrome(ws, currentUrl)`.
  - A permission request renders `PermissionPrompt` in the overlay with the text `<origin> wants to use your camera and microphone` (screen for `display-capture`, notifications, location), and Allow / Block call `answer`.
  - A `downloads.onDone` event pushes the toast `Downloaded <name>` with a `Show in folder` action that calls `downloads.show(path)`.

- [ ] **Step 3: Write the failing e2e test** (`browser.e2e.ts`) against fixture pages:
  - `target=_blank` link in School's in-pane browser → a new in-pane tab;
  - `window.open(url,'x','width=400,height=500')` → a new `BrowserWindow` whose session is `persist:ws-school`;
  - a download link → the file lands in the temp home's `Downloads`; from Work, in `Downloads/Work`;
  - `navigator.userAgent` in a view has no `Electron/`;
  - `getUserMedia` from a fixture page raises a permission request;
  - after `display-capture` is allowed for the fixture origin, `getDisplayMedia()` resolves with one video track (best effort for calls, design §6.5).

- [ ] **Step 4: Run and watch them fail.**
  - Run: `cd shell && npx vitest run src/permissions.test.ts src/downloads.test.ts src/viewPolicy.test.ts && npm run e2e -- browser` and `cd prototype && npx vitest run src/host/browserControls.test.tsx`
  - Expected: FAIL.

- [ ] **Step 5: Implement.**
  - The controls row in `WebPane`: back, forward, reload or stop, address bar, a loading indicator, and "Open in Chrome". The find bar sits under it.
  - Main installs `before-input-event` on each view and calls `paneKey`:
    - for `focusAddress` and `find` it focuses the shell UI and sends a `command` event;
    - for `NavCommand`s it applies them;
    - either way it prevents the page from seeing the key.
  - The permission and download handlers are set on each `persist:ws-*` session when it's created. `HOME` comes from `os.homedir()`, so e2e tests can point it at a temp folder.
  - **Screen share:** each session's `setDisplayMediaRequestHandler` grants the primary screen from `desktopCapturer.getSources({ types: ['screen'] })` once `display-capture` is allowed for that origin. Main enables the `WebRTCPipeWireCapturer` feature so capture can go through Plasma's portal.

- [ ] **Step 6: Run the tests and watch them pass.** Run the Step 4 commands plus both full suites. Expected: PASS.

- [ ] **Step 7: Commit.** `git commit -m "feat(shell): browser controls, pop-ups, downloads, permission prompts"`

---

### Task 7: Sleeping views

**Files:**
- Create: `shell/src/sleep.ts`, `shell/src/sleep.test.ts`, `shell/e2e/sleep.e2e.ts`
- Modify: `shell/src/{views.ts,main.ts}`, `prototype/src/host/WebPane.tsx` (shows a sleeping view's last snapshot or a `Sleeping` label until it's shown again)

**Interfaces:**
- Consumes: `ViewManager` (Task 4), `isCapturing` (Task 6), `system.sleepAfterMin` (Task 3).
- Produces in `sleep.ts`:
  - `interface ViewInfo { id: string; visible: boolean; lastVisibleAt: number; keepAwake: boolean; audible: boolean; capturing: boolean; asleep: boolean }`;
  - `pickSleepers(views: ViewInfo[], now: number, sleepAfterMs: number, memoryLow: boolean): string[]`.
    - It returns every non-exempt awake view hidden for at least `sleepAfterMs`.
    - When `memoryLow` is true it also adds the least recently visible non-exempt awake view, even if it's under the timeout.
    - Exempt means `visible || keepAwake || audible || capturing`.
- `ViewManager` gains:
  - `sleep(id)`: close the `webContents` and keep the spec;
  - waking on the next `show(id)`, which recreates the view at `lastUrl`;
  - a 30 s timer calling `pickSleepers`, with `memoryLow = os.freemem() / os.totalmem() < 0.15`.
  - Sleeping emits a `state` event with `asleep: true`.
  - The timer and the memory check can be injected, for tests.
  - Hidden views keep Electron's default `backgroundThrottling`, so they're throttled as soon as they're hidden (design §7.4).

- [ ] **Step 1: Write the failing unit tests.**
  - A view hidden 11 min with `sleepAfterMs` 10 min sleeps.
  - Hidden for 9 min, it doesn't sleep.
  - A view that is visible, `keepAwake`, audible or capturing never sleeps, even with `memoryLow`.
  - With `memoryLow`, of two hidden 1-minute views, the one with the older `lastVisibleAt` is added.
  - Views that are already asleep are never returned.

- [ ] **Step 2: Write the failing e2e test.** With injected time and `sleepAfterMin: 1`:
  - School's view, hidden after a switch to Design, is closed after the tick;
  - the Work email pane (`keepAwake`) isn't;
  - returning to School recreates the view at its last URL, with the cookie still present.

- [ ] **Step 3: Run and watch them fail.** Run: `cd shell && npx vitest run src/sleep.test.ts && npm run e2e -- sleep`. Expected: FAIL.

- [ ] **Step 4: Implement** as specified in the Interfaces block.

- [ ] **Step 5: Run the tests and watch them pass.** Run the Step 3 commands plus `cd shell && npm test`. Expected: PASS.

- [ ] **Step 6: Commit.** `git commit -m "feat(shell): background views sleep with exemptions"`

---

### Task 8: Global keys and real volume

**Files:**
- Create: `shell/src/keysd/{evdev.ts,filter.ts,keysd.ts}`, `shell/src/keysd/{evdev,filter}.test.ts`, `shell/src/{keysFeed.ts,volume.ts,viewKeys.ts}`, `shell/src/{keysFeed,volume,viewKeys}.test.ts`, `shell/e2e/keys.e2e.ts`
- Modify: `prototype/src/input/{useShortcuts.ts,shortcutEngine.ts}` (a `launcher` action, raising the shell), `prototype/src/input/shortcutEngine.test.ts`, `prototype/src/shell/store.ts` (volume through the host), `shell/src/{views.ts,main.ts}` (view keys, zoom suppression, raise)

**Interfaces:**
- Produces in `evdev.ts`: `parseEvents(buf: Buffer): { type: number; code: number; value: number }[]`, reading 24-byte `input_event` records on x86-64. A trailing partial record is kept for the next call.
- Produces in `filter.ts`: `class KeyFilter` with `onEvent(e): KeyFeedEvent[]`. Token mapping:
  - key codes 125/126 → `Super`, 29/97 → `Control`, 56/100 → `Alt`;
  - 31 → `KeyS`, 25 → `KeyP`, 26 → `BracketLeft`, 27 → `BracketRight`, 38 → `KeyL`, 57 → `Space`;
  - any other key → `Other`.

  Rules:
  - modifier down and up are always forwarded;
  - other keys are forwarded only while `Super` is held, or (`Space` only) while `Alt` is held;
  - value 2 (auto-repeat) is dropped;
  - `REL_WHEEL` (type 2, code 8) becomes `{kind:'wheel', deltaY: -value * 100}`, forwarded only while `Super` is held;
  - `REL_WHEEL_HI_RES` is ignored.
- Produces in `keysd.ts`, the daemon:
  - it opens every `/dev/input/by-path/*-event-kbd` and `*-event-mouse`, and rescans every 5 s;
  - it serves `/run/wos-keys/keys.sock` (mode 0660);
  - it writes one JSON `KeyFeedEvent` per line to every client;
  - it logs nothing about keys.
- Produces in `keysFeed.ts`: `connectKeysFeed(path: string, emit: (e: KeyFeedEvent) => void): () => void`.
  - It reconnects every 2 s.
  - It emits `{kind:'status', connected}` on every change.
  - The path is `WOS_KEYS_SOCKET` or `/run/wos-keys/keys.sock`.
- Produces in `volume.ts`:
  - `parseVolume(out: string): number | null` (`"Volume: 0.45"` → 45; `" [MUTED]"` still gives the level);
  - `setVolume(pct)`, which runs `wpctl set-volume @DEFAULT_AUDIO_SINK@ <pct/100>`;
  - a 2 s poll that emits on change.
- Produces in `viewKeys.ts`: `viewKeyToken(code: string): string` (`MetaLeft`/`MetaRight` → `Super`, `ControlLeft`/`ControlRight` → `Control`, `AltLeft`/`AltRight` → `Alt`, anything else unchanged). Main uses it in each view's `before-input-event`:
  - **pages never see Win combos** (design §6.4): the Meta key itself, and any key while Meta is held, is prevented;
  - **fallback feed:** while the daemon is disconnected, main forwards those keys (and Control and Alt down/up) to the UI as `KeyFeedEvent`s, so shortcuts still work with a web view focused. Without the daemon, Win+Ctrl+scroll works over the shell UI only; that's acceptable, since the daemon always runs on the VM.
- `system.raise()`: main calls `show()`, `moveTop()` and `focus()` on the shell window and focuses the shell UI. The UI calls it on every `goHome` action, so Ctrl+Win over Konsole brings the shell forward (design §6.3). Task 11 adds the KWin rule that lets it take focus.
- The shortcut engine gains: `Alt` down plus `Space` down → `{ type: 'launcher' }`.

- [ ] **Step 1: Write the failing tests.**
  - `parseEvents`: a 48-byte buffer of two records parses both; a 30-byte buffer keeps the 6 trailing bytes.
  - `KeyFilter`:
    - `Super` down, `KeyS` down → `[down Super, down KeyS]`;
    - `KeyS` down without `Super` → `[]`;
    - `Alt`, `Space` → forwards `Space`;
    - a wheel of +1 with `Super` held → `deltaY: -100`; without it → `[]`;
    - auto-repeat is dropped.
  - Shortcut engine: `Alt` down, `Space` down → `launcher`.
  - `parseVolume('Volume: 0.45 [MUTED]')` is 45.
  - `viewKeyToken('MetaRight')` is `Super`, and `viewKeyToken('KeyS')` is `KeyS`.
  - A `goHome` from the feed calls `system.raise()` once; a music toggle (Win+S) doesn't call it.
  - `keysFeed`, against a temp Unix socket server: lines become events, a server restart emits `connected:false` and then `true`.
  - **Review Focus 1:** the UI's `useShortcuts` with a fake bridge:
    - feed `Super` down, then `status connected:false`: no dial opens after 300 ms, `engine.superDown()` is false, and DOM keydown handling is active again;
    - after `connected:true`, a DOM `keydown` Meta is ignored.

- [ ] **Step 2: Write the failing e2e test** (`keys.e2e.ts`). A fake keys server is set via `WOS_KEYS_SOCKET`.
  - Sending `Control` down, `Super` down, `Super` up, `Control` up while School's web view has focus brings the shell Home.
  - `Super` down, `KeyS` down/up, `Super` up toggles the music overlay.
  - With `Super` and `Control` held, a wheel of -100 raises the volume by 5. `wpctl` is replaced by a stub script on `PATH` that records its arguments.
  - Page zoom stays at 0 after a Ctrl+wheel while `Super` is held.
  - With no keys server: `sendInputEvent` Control+Meta down/up into School's focused view brings the shell Home, and the fixture page's own key log holds no `Meta` events.
  - A `goHome` increments `__wos.raiseCount`.

- [ ] **Step 3: Run and watch them fail.** Run: `cd shell && npm test && npm run e2e -- keys` and `cd prototype && npx vitest run src/input`. Expected: FAIL.

- [ ] **Step 4: Implement.**
  - With a host, `useShortcuts` always feeds the engine from `keys.onEvent`, and its DOM key listeners run only while the feed reports disconnected. It calls `engine.reset()` and closes the dial on every connect or disconnect. Without a host, DOM handling stays as today.
  - With a host, the store's `setVolume` calls `system.setVolume`, and `onVolume` updates `volume`.
  - Views' `zoom-changed` events while the feed reports `Super` held reset the zoom level.
  - **Home after scrolling:** a `goHome` that comes from a Ctrl+Win release is ignored when the volume changed during that same hold (the existing engine rule, now fed by the daemon).

- [ ] **Step 5: Run the tests and watch them pass.** Run the Step 3 commands plus `cd prototype && npm test`. Expected: PASS.

- [ ] **Step 6: Commit.** `git commit -m "feat(shell): global keys daemon feed and real volume"`

---

### Task 9: Native apps, web apps, launcher, Chrome fallback

**Files:**
- Create: `shell/src/{desktopEntry.ts,apps.ts,chrome.ts}`, `shell/src/{desktopEntry,chrome}.test.ts`, `prototype/src/host/{launcher.ts,Launcher.tsx}`, `prototype/src/host/launcher.test.tsx`
- Modify: `prototype/src/panes/AppField.tsx`, `prototype/src/personal/appTagStore.ts` (default tags from config), `prototype/src/shell/{Shell.tsx,store.ts}` (`launcherOpen`), `prototype/src/config/schema.ts` (export `WebApp`), `shell/src/{protocol.ts,main.ts}` (icons, app handlers)

**Interfaces:**
- Consumes: `WosBridge.apps`, `overlay.setFocusable`, `system.webApps` and `system.defaultAppTags` (Task 3), the `launcher` action (Task 8), `isAccessible(ws, locks, now)` (existing `locks/locks.ts`).
- Produces in `desktopEntry.ts`: `parseDesktopEntry(text: string, id: string): DesktopApp | null`.
  - It reads only the `[Desktop Entry]` group, taking `Name` and `Icon`, with `StartupWMClass` → `wmClass`.
  - It returns `null` for `NoDisplay=true`, `Hidden=true`, `Type` ≠ `Application`, or no `Exec`.
- Produces in `apps.ts`:
  - `listApps(dirs: string[]): DesktopApp[]`: dirs are XDG data dirs + `/share/applications`, the first id wins, sorted by name;
  - `resolveIcon(name, dirs): string | null`: hicolor 256/128/64/48/scalable `apps`, then `pixmaps`; returned as an `app://icon/<abs path>` URL served by the protocol (only files under `/run/current-system/sw/share`, `/nix/store`, `~/.local/share`);
  - `launchApp(id)`: `kstart --application <id>`, detached.
- Produces in `chrome.ts`: `chromeArgs(ws: WorkspaceId, url: string, home: string): string[]`, exactly the Global Constraints command line.
- Produces in `launcher.ts`:
  - `type LauncherItem = { kind: 'app'; app: DesktopApp; workspace: WorkspaceId } | { kind: 'web'; web: WebApp }`, where `WebApp` is the `system.webApps` element type, exported from `config/schema.ts`;
  - `launcherItems(apps, webApps, tagOf: (id) => WorkspaceId, locked: (ws) => boolean, query: string): LauncherItem[]`, which drops locked items, matches the query case-insensitively against the name, and orders prefix matches first, then by name.
- Produces `tagOf(appId)`: the `useAppTagStore` tag, then `defaultAppTags[appId]`, then `'personal'`.

- [ ] **Step 1: Write the failing tests.**
  - `parseDesktopEntry`:
    - a Konsole-like entry → `{id:'org.kde.konsole', name:'Konsole', icon:'utilities-terminal', wmClass:'konsole'}`;
    - `NoDisplay=true` → `null`;
    - keys from a `[Desktop Action new]` group are ignored.
  - `chromeArgs('school','https://x.test','/home/wos')` equals `['--ozone-platform=x11','--class=wos-chrome-school','--user-data-dir=/home/wos/.local/share/workspace-os/chrome/school','https://x.test']`.
  - `launcherItems`:
    - with School locked in, a Discord tagged Personal is excluded and Konsole (default `admin`) is kept;
    - the query `"di"` puts Discord before `"Audio Editor"` (a substring match);
    - the Gmail web app is excluded while Personal is locked out.
  - UI:
    - Alt+Space (a fake feed) opens the `Launcher` in the overlay and calls `overlay.setFocusable(true)`;
    - Enter on an app calls `apps.launch(id)`; on a web app it opens a browser tab in its Workspace with that URL and switches there;
    - Escape closes it and calls `setFocusable(false)`;
    - the AppField with a host lists `apps.list()` results tagged Personal, and the center cluster resolves Discord (`discord`), Chrome (`google-chrome`) and Gmail (web app);
    - with a host, the AppField shows no mock Steam or Game Pass games (recent-game slots stay empty until step 5, design §6.6);
    - without a host, the AppField works as today.

- [ ] **Step 2: Run and watch them fail.** Run: `cd shell && npm test` and `cd prototype && npx vitest run src/host src/panes`. Expected: FAIL.

- [ ] **Step 3: Implement.** The "Open in Chrome" button (Task 6) is wired through `apps.openInChrome`, which spawns `google-chrome-stable` with `chromeArgs`.

- [ ] **Step 4: Run the tests and watch them pass.** Run: `cd shell && npm test` and `cd prototype && npm test`. Expected: PASS.

- [ ] **Step 5: Commit.** `git commit -m "feat: real app list, launcher, web apps, Chrome fallback"`

---

### Task 10: Locks on native apps

**Files:**
- Create: `shell/src/kwinLocks.ts`, `shell/src/kwinLocks.test.ts`, `prototype/src/host/locks.ts`, `prototype/src/host/locks.test.ts`
- Modify: `shell/src/main.ts` (`apps.setLocked` handler), `prototype/src/App.tsx` (lock-sync effect)

**Interfaces:**
- Consumes: `tagOf` (Task 9), `isAccessible` and `useLockStore` (existing), `WosBridge.apps.setLocked`.
- Produces in `host/locks.ts`: `lockedSet(apps: DesktopApp[], tagOf, locks: Lock[], now: number): LockedSet`.
  - `desktop` holds the ids of apps whose Workspace isn't accessible.
  - `wmClass` holds `wos-chrome-<ws>` for each inaccessible Workspace, plus each locked app's own `wmClass`.
- Produces in `kwinLocks.ts`: `lockScript(set: LockedSet, previous: LockedSet): string`, a KWin 6 script (JavaScript text) that:
  - defines `matches(w, s)`: `s.desktop` includes `w.desktopFileName`, or `s.wmClass` includes `w.resourceClass`;
  - touches only windows with `normalWindow` true, and never windows whose `resourceClass` is `workspace-os` (the shell and its overlay);
  - **hides** each window matching `set` (`minimized = true`, `skipSwitcher = true`, `skipTaskbar = true`): at once, on `workspace.windowAdded`, and on `workspace.windowActivated`;
  - **restores** each window that matches `previous`, doesn't match `set`, and has `skipSwitcher` set (`minimized = false`, `skipSwitcher = false`, `skipTaskbar = false`). Plasma's own windows and windows the owner minimized are left alone.
- Produces `applyLocks(set)` in `kwinLocks.ts`:
  - it writes the script to `$XDG_RUNTIME_DIR/wos-locks.js`;
  - it unloads the previous one (`busctl --user call org.kde.KWin /Scripting org.kde.kwin.Scripting unloadScript s wos-locks`);
  - it loads the new one (`loadScript ss <path> wos-locks`, which returns the script id);
  - it runs `busctl --user call org.kde.KWin /Scripting/Script<id> org.kde.kwin.Script run`.
  - `busctl` calls go through an injectable runner, for tests.
  - It keeps the last set it applied as the next `previous`. The first call after the shell starts uses every known app id and every `wos-chrome-<ws>` class as `previous`, so windows hidden by a lock that ended while the shell was down come back.

- [ ] **Step 1: Write the failing tests.**
  - `lockedSet`:
    - School locked in → Discord (Personal) and `wos-chrome-personal`, `wos-chrome-work`, etc. are in the set; `wos-chrome-school`, `wos-chrome-admin` and Konsole aren't;
    - Personal locked out → only Personal apps and `wos-chrome-personal`;
    - no locks → empty lists.
  - `lockScript`: run the text in `node:vm` against a fake `workspace` (`windowList()`, `windowAdded`/`windowActivated` signals with `connect`) holding a Discord window, a Konsole window and the shell window:
    - after the run, Discord is minimized and skipped, and Konsole and the shell aren't;
    - running a script built from an empty set, with the School set as `previous`, restores Discord;
    - a Discord window added later is hidden at once;
    - a Plasma popup (`normalWindow: false`, `skipSwitcher: true`) and the shell window are never changed.
  - `applyLocks` issues `unloadScript`, `loadScript` and `run`, in that order, against the fake runner.
  - **Review Focus 5:** with a fake bridge, an active School lock already in `useLockStore`, and the app list loaded, mounting `App` calls `apps.setLocked` with Discord in `desktop`, without any lock change.

- [ ] **Step 2: Run and watch them fail.** Run: `cd shell && npx vitest run src/kwinLocks.test.ts` and `cd prototype && npx vitest run src/host/locks.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement.**
  - `App.tsx` effect: compute `lockedSet` on mount, on every lock-store or tag change, on the app list arriving, and when a lock's `endsAt` passes (the existing 1 s interval in `Shell.tsx` already prunes). Call `apps.setLocked` only when the set changed (compare as JSON).
  - The shell main process calls `applyLocks` and logs `busctl` failures once.

- [ ] **Step 4: Run the tests and watch them pass.** Run: `cd shell && npm test` and `cd prototype && npm test`. Expected: PASS.

- [ ] **Step 5: Commit.** `git commit -m "feat(shell): Workspace locks hide native app windows"`

---

### Task 11: The full NixOS system

**Files:**
- Create: `os/pkgs/wos.nix`, `os/pkgs/lookandfeel/` (a Plasma look-and-feel package), `os/modules/{shell,apps,update}.nix`
- Modify: `flake.nix` (adds `nixosConfigurations.wos-vm` and `packages.x86_64-linux.{wos-ui,wos-shell}`), `os/modules/desktop.nix`, `os/tests/eval.sh`, `os/README.md`

**Interfaces:**
- Consumes: the modules from Task 1, `shell/` and `prototype/` (built by Nix).
- Produces:
  - `wos-ui`: `buildNpmPackage` of `prototype/`, outputting `dist/`.
  - `wos-shell`: `buildNpmPackage` of `shell/` with `ELECTRON_SKIP_BINARY_DOWNLOAD=1`, outputting `lib/wos/{main.js,preload.js,keysd.js}` plus two binaries:
    - `bin/wos-shell`, a wrapper: `${electron}/bin/electron --ozone-platform=x11 --class=workspace-os $out/lib/wos/main.js`, with `WOS_UI_DIR=${wos-ui}/dist`;
    - `bin/wos-keysd`, which runs `${nodejs}/bin/node $out/lib/wos/keysd.js`.
  - Both `npmDepsHash` values are computed with `prefetch-npm-deps`.
- Produces `nixosConfigurations.wos-vm`: base + desktop + vmware + shell + apps + update.

- [ ] **Step 1: Extend `os/tests/eval.sh` with failing checks.**

```bash
check wos-vm systemd.user.services.wos-shell.serviceConfig.Restart '"on-failure"'
check wos-vm systemd.user.services.wos-shell.startLimitBurst 3
check wos-vm systemd.user.services.wos-shell.onFailure '["wos-recovery.service"]'
check wos-vm systemd.services.wos-keysd.serviceConfig.RuntimeDirectory '"wos-keys"'
check wos-vm users.groups.wos-keys.members '["wos"]'
check wos-vm services.flatpak.enable true
check wos-vm programs.steam.enable true
checkContains wos-vm 'environment.etc."xdg/kwinrc".text' '[ModifierOnlyShortcuts]'
checkContains wos-vm 'environment.etc."xdg/kwinrc".text' 'zoomEnabled=false'
checkContains wos-vm 'environment.etc."xdg/kwinrulesrc".text' 'title=wos-overlay'
checkContains wos-vm 'environment.etc."xdg/kwinrulesrc".text' 'wmclass=workspace-os'
checkContains wos-vm 'environment.etc."xdg/kglobalshortcutsrc".text' '_launch=none'
```

- [ ] **Step 2: Run them and watch them fail.** Run: `bash os/tests/eval.sh`. Expected: FAIL on the new lines.

- [ ] **Step 3: Implement the modules.**
  - `shell.nix`:
    - the `wos-shell` user service: `wantedBy graphical-session.target`, `partOf graphical-session.target`, `Restart=on-failure`, `RestartSec=1`, `StartLimitIntervalSec=60`, `StartLimitBurst=3`, `OnFailure=wos-recovery.service`;
    - `wos-recovery`, a user oneshot that runs `notify-send "Workspace OS" "The shell stopped after 3 crashes. Ctrl+Alt+T opens a terminal."`;
    - the `wos-keysd` system service: `RuntimeDirectory=wos-keys`, `Group=wos-keys`, `UMask=0007`, restart always;
    - group `wos-keys` with member `wos`.
  - `desktop.nix` additions, as `/etc/xdg` files and a package:
    - **look and feel:** `kdeglobals` `[KDE] LookAndFeelPackage=org.wos.desktop`; the look-and-feel package's `contents/layouts/org.kde.plasma.desktop-layout.js` creates no panels, uses the plain `org.kde.desktopcontainment` desktop (no icons), and sets every desktop's wallpaper plugin to `org.kde.color`, color `#0e0f11`;
    - **kwinrc:** `[ModifierOnlyShortcuts] Meta=` and `[Plugins] zoomEnabled=false`;
    - **kglobalshortcutsrc:** sets KRunner's `_launch=none`, sets `Lock Session` and the display configuration's `Meta+P` entries to `none`, and keeps Konsole's `Ctrl+Alt+T`;
    - **kwinrulesrc:** two rules, the overlay first:
      - title `wos-overlay`: keep-above, skip switcher, skip taskbar, no border;
      - window class `workspace-os`: focus stealing prevention set to none, so `system.raise()` can bring the shell forward (Task 8).
  - `apps.nix`:
    - Konsole and Dolphin (part of Plasma), `google-chrome`, `discord`, `programs.steam.enable`;
    - `services.flatpak.enable` with the Flathub remote added by a oneshot;
    - `libnotify` for `notify-send`.
  - `update.nix`: `wos-update`, a `writeShellScriptBin` that:
    - runs `git -C ~/workspace-os pull --ff-only origin "$(cat ~/.config/workspace-os/branch 2>/dev/null || echo claude/cool-brahmagupta-7tem7g)"`;
    - then `sudo nixos-rebuild switch --flake ~/workspace-os#wos-vm`;
    - then `systemctl --user restart wos-shell`.
  - `README.md`: switching from the risk-check build to the full system with `sudo nixos-rebuild switch --flake ~/workspace-os#wos-vm`, then `wos-update` for later updates.

- [ ] **Step 4: Run the checks.**
  - Run: `git add -A flake.nix os && bash os/tests/eval.sh && nix build .#wos-shell .#wos-ui --no-link && nix build .#nixosConfigurations.wos-vm.config.system.build.toplevel --no-link`
  - Expected: every check `ok`, and all three builds succeed.

- [ ] **Step 5: Smoke-test the Nix-built shell under Xvfb.**
  - Run: `xvfb-run -a env WOS_TEST=1 WOS_CONFIG_DIR=$(mktemp -d) $(nix build .#wos-shell --print-out-paths --no-link)/bin/wos-shell --no-sandbox`, with a 15 s timeout, checking the log for the shell UI's `ready` line (main logs `wos: ui ready` on the shell UI's `did-finish-load`).
  - Expected: `wos: ui ready` printed, exit by timeout, no `Error` lines.

- [ ] **Step 6: Commit.** `git commit -m "feat(os): full wos-vm system with shell, keys daemon, apps and Plasma setup"`

---

### Task 12: Risk-check results and the acceptance checklist

**Files:**
- Create: `os/ACCEPTANCE.md`
- Modify: `docs/superpowers/specs/2026-12-10-phase2-base-and-panes-design.md` (risk-check results under §6.7), `os/README.md`, `prototype/README.md` (the shell dev commands), and whatever fallback the results call for

**Interfaces:**
- Consumes: the owner's pasted risk-check results (Task 1).

- [ ] **Step 1: Record the results.** Write each check's outcome under design §6.7, with the date.

- [ ] **Step 2: Apply the fallbacks the results call for.** Each one is its own commit, with an `eval.sh` check that fails first:
  - check 1 (graphics) failed: `/etc/xdg/kwinrc` `[Compositing] Backend=QPainter`, and the shell's animations respect a new `system.reducedEffects` flag set in `SHELL_DEFAULTS`;
  - check 3 (clipboard) failed for native apps: package the clipway-patched open-vm-tools as an overlay of `open-vm-tools`;
  - check 7 (sign-in) failed for a service: add the service's sign-in host to `system.chromeOnly: string[]`. Navigation to a listed host opens Chrome instead. This needs a new `viewPolicy` unit test, `chromeOnlyHost(url, list)`.
  - If every check passed, write that and skip this step.

- [ ] **Step 3: Write `os/ACCEPTANCE.md`.** It holds the 12 checks of design §11, word for word, as a checklist. Also include:
  - a "Report back" block to fill in;
  - the known gap (Win+Ctrl+scroll over a native app may also zoom it);
  - the commands `wos-update` and `journalctl --user -u wos-shell -b`.

- [ ] **Step 4: Run every suite.**
  - Run: `cd prototype && npm test && npm run build && node scripts/smoke.mjs`, then `cd ../shell && npm test && npm run e2e`, then `cd .. && bash os/tests/eval.sh && nix build .#nixosConfigurations.wos-vm.config.system.build.toplevel --no-link`
  - Expected: all green; the smoke script shows no console errors.

- [ ] **Step 5: Commit and push.** `git commit -m "docs(os): risk-check results and acceptance checklist"`, then push the branch and hand `os/ACCEPTANCE.md` to the owner.
