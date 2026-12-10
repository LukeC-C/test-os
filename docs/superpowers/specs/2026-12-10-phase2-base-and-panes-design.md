# Phase 2, steps 1–2: VM base and real browser panes — Design

**Status:** draft for the owner's review (2026-12-10).
**Parent spec:** [Workspace OS design](2026-12-09-workspace-os-design.md) (v0.5). Where this doc is silent, the parent spec holds.

Markers follow the parent spec: **[owner]** decided by the owner, **[call]** Claude's proposal (listed in §13 for review).

---

## 1. Intent

The owner will **live in the Phase 2 VM day to day**, on their current Windows 11 PC. **[owner]** Steps 1 and 2 make that possible:
- a rebuildable Linux VM boots straight into the Workspace OS shell;
- real websites appear in its panes, with one signed-in session per Workspace.

Agents, music, calendar data and usage figures stay mocked until steps 3–5.

The parent spec's reasons still drive every choice: nothing lost compared with Windows, the environment can be reshaped quickly, and every change can be undone.

## 2. Phase 2 map [owner]

| Step | What | Doc |
|---|---|---|
| 1 | **Base:** a rebuildable VM that boots into the shell, with the real Win key | this doc |
| 2 | **Real browser panes:** real sites, separate logins per Workspace, background panes asleep | this doc |
| 3 | Config in git: every change a commit, one-click revert, keyring, private state repo | later |
| 4 | Real agents on the owner's Pro login | later |
| 5 | Real data: Spotify, calendar, usage figures | later |

## 3. Goals, non-goals, anti-goals

**Goals.** Steps 1–2 are done when all of these hold on the owner's PC:
1. One documented path takes a new VMware VM to the running shell, and running it again gives the same system.
2. The VM boots (auto sign-in) straight into the full-screen shell.
3. The global shortcuts (parent spec §6.4) work wherever focus is: the shell UI, inside a web page, or over a native app window.
4. Every browser pane and browser tab shows real sites. Each Workspace has its own sign-ins, and they survive a reboot.
5. Text copy-paste works both ways between Windows and the VM, and the owner's Windows files can be reached from the VM.
6. Native apps (terminal, file manager, Chrome, Discord, Steam) launch from the shell.
7. System volume is real.
8. Web views of Workspaces in the background sleep to save RAM.
9. Any OS change can be undone by booting the previous version.

**Non-goals (later steps or phases):** real agents; real Spotify, calendar and usage data; config in git with commits and the state repo; sign-in checks against real services; the Admin terminal and file explorer; the Windows VM; the laptop; Hyprland.

**Anti-goals:**
- Mock content mistaken for real, for example a scripted "Midterm moved" bubble during daily use.
- A shell crash that leaves a blank screen with no way out.
- Specifics (school, employer, real URLs) committed to the public repo.
- The Win key reaching Windows instead of the shell in normal use (Win+L and Ctrl+Alt+Del excepted).
- More friction than Windows, for example signing in again on every boot.

## 4. Constraints

| Area | Constraint |
|---|---|
| Host | Windows 11, 16 GB RAM, Ryzen + AMD GPU. The VM gets **8 GB and 4 vCPUs** by default. **[call]** |
| Repo | Public. Real names and URLs live in `~/.config/workspace-os/local.json` on the VM, never in git. Nix flakes only see git-tracked files, so private values are read **at runtime**, never baked into a build. |
| Dev machine | Claude's cloud machine can't run VMs, but it can build the OS and the shell and run their tests. Booting the VM and the acceptance checks happen on the owner's PC. |
| Network (dev) | The NixOS binary cache is reachable from the dev machine; Fedora's mirrors are not. |
| Electron | No Widevine, so DRM video (Netflix, Spotify's web player) won't play in panes; use native apps. Chrome extensions, including password managers, mostly don't work in Electron. |
| Clipboard | VMware's copy-paste agent only understands the X11 clipboard; Wayland apps' copies don't reach Windows out of the box ([KDE bug 470057](https://bugs.kde.org/show_bug.cgi?id=470057)). |

## 5. Approaches

| Decision | Options weighed | Chosen |
|---|---|---|
| VM app | **VMware Workstation Pro** (free for personal use): best 3D for Linux guests, grabs the Win key in full screen; weak Wayland copy-paste. **VirtualBox 7.2:** better Wayland copy-paste, weaker 3D, slow when Windows' Hyper-V or memory integrity is on. **Hyper-V:** no 3D for Linux guests. | VMware **[call, approved]** |
| Compositor | **KWin (Plasma 6):** runs well in VMs; Wi-Fi, Bluetooth, notifications, file pickers and settings come with it. **Hyprland:** live-reload config, but not supported in VMs (needs 3D, black-screen reports in VMware). Revisit on bare metal; the shell doesn't care. | KWin **[call, approved]** |
| Distro | **NixOS:** whole OS is one config in this repo; rebuild is one command; every change can be rolled back at boot; the laptop gets the identical system; buildable on the dev machine. Cost: learning curve; random Linux downloads are clunkier (Flatpak and AppImage still work). **Fedora KDE + setup script:** mainstream, but rollback is weaker, the script drifts from reality, and it can't be tested from the dev machine. **Arch + Hyprland:** dropped (Hyprland in VMs, rolling updates on a daily driver). | NixOS **[owner]** |
| Web panes | **A. `WebContentsView`s laid over the shell** (Electron's recommended way): agents can drive them with Playwright later. Cost: native views draw above all shell HTML, so overlays need extra work (§7.5), and pane sizes must be synced to the main process. **B. `<webview>` tags inside the React panes:** overlays and resizing just work, but Electron discourages the tag and Playwright can't see inside it. | A **[owner]** |

## 6. Step 1: the base

### 6.1 Repo layout [call]
- `os/`: the NixOS flake, with `flake.nix`, `flake.lock`, `hosts/vm/` (VMware guest settings and the disk layout) and `modules/` (desktop, shell, keys, apps, VMware integration).
- `shell/`: the Electron main process and preload, in TypeScript.
- `prototype/`: stays the shell UI (the React app). It may be renamed later; not in this work.

### 6.2 Install, update, undo
- **VMware setup:** documented steps plus a `.vmx` template: UEFI, 3D acceleration on, 8 GB RAM, 4 vCPUs, a 100 GB growable disk, and the Windows user folder as a shared folder. **[call]**
- **Install:** boot the official NixOS minimal ISO, then run **one command** that fetches the installer from this public repo. It partitions the disk declaratively (disko), installs the flake's `wos-vm` system, asks for the user password, and reboots into the shell.
- **Update:** a `wos-update` command pulls the repo and runs `nixos-rebuild switch`, then restarts the shell. It tracks a configurable git branch: this working branch until it's merged, then `main`. **[call]**
- **Undo:** the boot menu lists previous system versions, and `nixos-rebuild switch --rollback` does the same from a terminal. VMware snapshots are an extra safety net before big changes.

### 6.3 Desktop session
- Plasma 6 on Wayland (KWin), with SDDM auto sign-in. The Plasma panels and desktop icons are removed, and "Win opens the app launcher" is turned off. Plasma's notifications, network, Bluetooth, portals and System Settings stay. **[call]**
- The shell runs as a systemd user service that starts full screen and restarts if it crashes.
- **Recovery:** if the shell crashes 3 times within a minute, it stops restarting and the plain Plasma desktop shows a notice. **Ctrl+Alt+T** (a KWin binding) opens a terminal whether or not the shell is running. **[call]**
- **Native apps** open as normal KWin windows above the shell. Ctrl+Win raises the shell and shows Home; Alt+Tab (KWin's switcher) gets back to native windows. Launching an app that's already running focuses it. **[call]**

### 6.4 Keys
- In full screen, VMware grabs the keyboard, so Win goes to Linux. Windows keeps Win+L and Ctrl+Alt+Del. The VM sets `superKey: "Meta"`.
- Shortcuts reach one shortcut engine (the existing one in the UI) from three sources:
  - the **shell UI**: key events, as today;
  - **web views**: the main process intercepts shortcut keys before the page sees them (`before-input-event`) and forwards them. Pages never receive the Win-key combos;
  - **native app windows**: `keyd` turns the modifier-only gestures (Win hold, Ctrl+Win tap) into ordinary key events, and KWin binds those globally and forwards them to the shell through a small local command, `wosctl`.
- The tap and hold rules in parent spec §6.1 are unchanged.

### 6.5 Windows integration
- **open-vm-tools** in the guest.
- **Shared folder:** the owner's Windows user folder is mounted at `~/Windows`. **[call]**
- **Clipboard** (must work both ways for text):
  - The shell runs in X11 compatibility mode (`--ozone-platform=x11`), because VMware's agent bridges the X11 clipboard. **[call]**
  - Copies from native Wayland apps reach Windows through KWin's sync between Wayland and X11. The risk check (§6.7) verifies this.
  - Fallback: the patched guest tools that add Wayland clipboard support ("clipway").
- **Display:** the VM's resolution follows the VMware window; the scale factor is in config.
- **Audio:**
  - VMware's virtual sound card plays through Windows' default device, so the headset stays managed by Windows.
  - Win+Ctrl+scroll sets the PipeWire default sink's volume. The volume HUD shows the real value, and the volume persisted in the UI store gives way to it.

### 6.6 Apps
- `os/modules/apps.nix` lists the installed apps: Konsole, Dolphin, Google Chrome, Discord and Steam, with Flatpak enabled for anything else. The owner edits this list. **[call]**
- **Personal's app field** shows real installed apps, read from their `.desktop` entries (name, icon, launch command).
  - The existing per-app Workspace tags persist, and new installs default to Personal (parent spec §9.3).
  - The center cluster resolves Discord, Gmail and Chrome to real entries.
  - Recent-game slots stay empty until step 5 (Steam) and Phase 3 (Game Pass).
- **Web apps** such as Gmail are config entries (`name`, `url`, `workspace`) that open as a browser tab in that Workspace's session. **[call]**

### 6.7 Risk check: the first milestone
Before the rest is built, the owner installs a minimal version of the flake: Plasma, open-vm-tools, keyd, and a test Electron window in X11 mode. They check five things and report back:

| # | Check |
|---|---|
| 1 | KWin is compositing on VMware's 3D driver (not software rendering), and animations are smooth |
| 2 | In full screen, the Win key reaches Linux |
| 3 | Text copy-paste works both ways, from the test window and from a native Wayland app (Konsole) |
| 4 | The shared folder is visible |
| 5 | Sound plays |

The results decide the clipboard fallback and are written into this doc. If check 1 fails, the fallback is software rendering with reduced effects.

## 7. Step 2: real browser panes

### 7.1 Window model [call]
- **One full-screen Electron window** holds the shell UI (the existing React app) and every web view.
- A Workspace is the set of views shown while it's active. Switching Workspaces hides one set and shows another, so it's instant and keeps page state.
- The parent spec's "each Workspace is a window" changes to this wording (v0.5).
- The shell UI loads from bundled files over a custom `app://` scheme. Only the shell UI gets the `wos` bridge; web pages never do.

### 7.2 Web views
- **Which panes become real:** every `browser` pane and browser tab, the Work browser tab (`workTabs`), and the Work email pane (Outlook on the web in the Work session; agents still never read it). **[call]**
- **`WebPane` component:**
  - It reports its on-screen rectangle and visibility to the main process, which places the view to match, including during pane resizing.
  - In a plain browser (`npm run dev`, Vitest, the smoke script) it shows today's placeholder, so the prototype keeps working without Electron.
- **Browser controls in each pane** **[call]**:
  - the existing tab strip, with titles and favicons;
  - address bar, back, forward and reload, plus a loading indicator;
  - keys: Ctrl+L (address), Ctrl+R (reload), Alt+←/→ (back and forward), Ctrl+F (find), Ctrl+= / Ctrl+- / Ctrl+0 (zoom).
- **Links that open new windows:**
  - Ordinary new-tab links open a new tab in the pane (panes with a tab strip), or a new Workspace tab where `allowNewTabs` is on. Otherwise they navigate in place.
  - Sign-in pop-ups (`window.open` with size features) open as real small windows in the same session, so Microsoft and Google sign-in flows work.
- **Downloads** go to `~/Downloads`, followed by a toast with "Show in folder".
- **Site permissions:** camera, microphone, screen share and notifications are asked through a shell prompt and remembered per site per Workspace. **[call]**
- **URLs:**
  - Browser panes get a `url` config field; real URLs go in `local.json`.
  - Each pane reopens at its last URL after a restart. **[call]**
- The Shopping tab's right-click "Send to agent" passes the real page URL and title.

### 7.3 Sessions
- **One persistent session per Workspace** (`persist:ws-<id>`): cookies are kept on disk, so sign-ins survive reboots like a normal browser. **[call]**
- **Work** gets its own session (parent spec §9.2). It is also persistent, so work email doesn't need sign-in and MFA every boot. Nothing from Work is shared with other Workspaces or synced anywhere. **[call, flagged for the owner]**
- Pop-ups and new tabs inherit their opener's session.

### 7.4 Sleeping
- The visible Workspace's views are always awake.
- Other Workspaces' views are throttled at once. After `sleepAfterMin` (default **10**) they're closed; they reopen at their last URL when you return. The page reloads, but sign-ins are kept. **[call]**
- Under memory pressure, the least recently used Workspace sleeps first. The builder picks the threshold.

### 7.5 Overlays over web views
Native web views draw above all shell HTML. Two techniques handle this. **[call]**
- **Modal states freeze:** the lock menu, the prereq and loading blur, context menus and dialogs. Each affected view is swapped for a screenshot in the shell UI (blurred where the spec blurs) until the state ends.
- **Floating overlays stay live:** the music overlay, Workspace pop-ups, toasts, the volume HUD and tooltips that overlap a pane.
  - They render in a transparent overlay view stacked on top, sized to each overlay's own box, so the rest of the page stays clickable.
  - They share state with the shell UI; the builder picks the sync mechanism.
- Home and the dial have no web views, so they're unaffected.

### 7.6 Security
- Web views:
  - are sandboxed;
  - have no Node access and no preload;
  - run with context isolation;
  - can't navigate to the shell's `app://` origin.
- The `wos` bridge is narrow and typed, and it is exposed only to the shell UI.

## 8. Mock content in daily use [call]

A `demo` switch keeps mock content from being mistaken for real. It is **on** in the browser prototype and **off** in the real shell.

When off:
- no scripted agent bubbles, notifications, pop-ups or chat replies (the agent bar shows agents as "offline until step 4");
- no seeded todos, ideas or products;
- panes whose data is still mocked (music, Calendar view, usage ring, Admin logs) carry a small "sample" tag.

## 9. Config

- Defaults stay bundled, as today.
- The main process reads `~/.config/workspace-os/local.json` at runtime and watches it, so edits apply live. It is merged with the existing `applyLocalOverrides`. An invalid file keeps the last good config and shows a toast, as today.
- New fields:
  - browser and email panes: `url`
  - system: `demo`, `sleepAfterMin`
  - top level: `webApps`
- Step 3 replaces this with the git-backed config folder.

## 10. Testing

**On the dev machine:**
- Vitest for the UI, and for the main process's logic, which is kept in plain functions: view bounds, the sleep policy, session naming, the new-window policy and key forwarding.
- Electron end-to-end tests under Xvfb with Playwright's Electron support, against local test pages (no real sites). They cover:
  - views match pane rectangles, including after a resize;
  - sessions are isolated (a cookie set in School isn't visible in Work);
  - new-tab and pop-up handling;
  - sleep and wake;
  - shortcuts fire from inside a focused web view;
  - modal freeze and live floating overlays.
- `nix build` of the shell package and the full `wos-vm` system, and `nix flake check`.

**On the owner's PC:** the risk check (§6.7), then the acceptance checklist (§11). Each run is reported back.

## 11. Acceptance checklist (owner, on the PC)

1. New VM to shell via the documented steps and one install command.
2. After a reboot, the VM lands in the shell with no sign-in prompt.
3. On Home, Win hold opens the dial; Ctrl+Win returns Home from a web page and from Konsole; Win+S toggles music from inside a web page.
4. School's LMS pane, Design's GitHub tab and the Work email pane show the real sites. Signing in to one Workspace doesn't sign in another, and sign-ins survive a reboot.
5. Text copied in Windows pastes into a web pane and into Konsole, and the reverse works too. Windows files open from `~/Windows`.
6. Discord, Steam and Chrome launch from Personal's app field.
7. Win+Ctrl+scroll changes the real volume.
8. With three Workspaces opened and left for 10 minutes, the background ones sleep and come back signed in.
9. A deliberately broken update is undone by picking the previous version at boot.
10. The music overlay, opened over a web pane, leaves the rest of the page clickable.

## 12. Left to the builder

- Electron version: current stable. The VM runs nixpkgs' Electron, and development uses npm's, on the same major version.
- Build tooling for the main process and preload.
- The shape of the IPC messages.
- The overlay state-sync mechanism.
- Exact keyd and KWin wiring.
- Disk layout details.
- The memory-pressure threshold.
- How the "sample" tag looks (minimal).
- How `wosctl` talks to the shell (a local socket or D-Bus).

## 13. Calls made (for the owner's review)

- VM defaults: 8 GB RAM, 4 vCPUs, 100 GB disk.
- Repo layout: `os/`, `shell/`, and `prototype/` kept as the UI.
- `wos-update` tracks this working branch until it's merged.
- Plasma kept underneath with its panels removed; Ctrl+Alt+T terminal and a crash fallback to plain Plasma.
- Native apps as normal windows above the shell; Alt+Tab to reach them.
- `~/Windows` shared folder; the shell in X11 mode for copy-paste.
- Starting app list, plus Flatpak; web apps as config entries.
- One full-screen window instead of one window per Workspace.
- The Work email pane becomes real Outlook on the web, in the Work session.
- Pane browser controls and keys (§7.2); permission prompts remembered per site per Workspace.
- Persistent sessions for every Workspace, **Work included** (flagged).
- Background views sleep after 10 minutes.
- Overlays: freeze for modal states, live overlay layer for floating ones.
- `demo` switch off in the real shell; "sample" tags on mocked panes.

## 14. Changelog

- **2026-12-10:** first draft.
