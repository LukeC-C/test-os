# Phase 2, steps 1–2: VM base and real browser panes — Design

**Status:** approved by the owner (2026-12-13). Implementation plan: [2026-12-13-phase2-base-and-panes.md](../plans/2026-12-13-phase2-base-and-panes.md).
**Parent spec:** [Workspace OS design](2026-12-09-workspace-os-design.md) (v0.6). Where this doc is silent, the parent spec holds.

Markers follow the parent spec: **[owner]** decided by the owner, **[call]** Claude's proposal (listed in §13 for review).

---

## 1. Intent

The owner will **live in the Phase 2 VM day to day**, on their current Windows 11 PC. **[owner]** Steps 1 and 2 make that possible:
- a rebuildable Linux VM boots straight into the Workspace OS shell;
- real websites appear in its panes, with one signed-in session per Workspace;
- native apps run alongside, under the same Workspace locks.

Agents, music, calendar data and usage figures stay mocked until steps 3–5.

The parent spec's reasons still drive every choice: nothing lost compared with Windows, the environment can be reshaped quickly, and every change can be undone.

## 2. Phase 2 map [owner]

| Step | What | Doc |
|---|---|---|
| 1 | **Base:** a rebuildable VM that boots into the shell, with the real Win key and native apps | this doc |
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
6. Native apps launch from the shell, and **locks apply to them too**. **[owner]**
7. System volume is real.
8. Web views of Workspaces in the background sleep to save RAM, unless they're doing something you'd notice stopping.
9. Any OS change can be undone by booting the previous version.
10. **Best effort:** voice and video calls work in the VM (mic, camera, Discord voice, meetings in a pane). If they can't be made to work yet, calls stay on Windows until later. **[owner]**

**Non-goals (later steps or phases):**
- real agents;
- real Spotify, calendar and usage data;
- config in git with commits, and the state repo;
- sign-in checks against real services;
- the Admin terminal and file explorer;
- what Workspaces do across several monitors;
- the Windows VM;
- the laptop;
- Hyprland.

**Anti-goals:**
- Mock content mistaken for real, for example a scripted "Midterm moved" bubble during daily use.
- A shell crash that leaves a blank screen with no way out.
- Specifics (school, employer, real URLs) committed to the public repo.
- The Win key reaching Windows instead of the shell in normal use (Win+L and Ctrl+Alt+Del excepted).
- More friction than Windows, for example signing in again on every boot.
- A lock that one Alt+Tab gets around.

## 4. Constraints

| Area | Constraint |
|---|---|
| Host | Windows 11, 16 GB RAM, Ryzen + AMD GPU. The VM gets **8 GB and 4 vCPUs** by default. **[call]** |
| Monitors | One today. Nothing may assume exactly one: more will come later. **[owner]** |
| Sign-ins | The owner types passwords themselves (no password manager), and approves second factors on their phone (codes or app approval). **[owner]** |
| Repo | Public. Real names and URLs live in `~/.config/workspace-os/local.json` on the VM, never in git. Nix flakes only see git-tracked files, so private values are read **at runtime**, never baked into a build. |
| Dev machine | Claude's cloud machine can't run VMs, but it can build the OS and the shell and run their tests. Booting the VM and the acceptance checks happen on the owner's PC. |
| Network (dev) | The NixOS binary cache is reachable from the dev machine; Fedora's mirrors are not. |
| Electron | No Widevine, so DRM video (Netflix, Spotify's web player) won't play in panes; use native apps. Chrome extensions mostly don't work. Google may refuse sign-in in browsers it detects as embedded. |
| Clipboard | VMware's copy-paste agent only understands the X11 clipboard; Wayland apps' copies don't reach Windows out of the box ([KDE bug 470057](https://bugs.kde.org/show_bug.cgi?id=470057)). |
| Linux X11 windows | A transparent window can't forward mouse hover through itself; it can only take input inside a set shape. |

## 5. Approaches

| Decision | Options weighed | Chosen |
|---|---|---|
| VM app | **VMware Workstation Pro** (free for personal use): best 3D for Linux guests, grabs the Win key in full screen; weak Wayland copy-paste. **VirtualBox 7.2:** better Wayland copy-paste, weaker 3D, slow when Windows' Hyper-V or memory integrity is on. **Hyper-V:** no 3D for Linux guests. | VMware **[call, approved]** |
| Compositor | **KWin (Plasma 6):** runs well in VMs; Wi-Fi, Bluetooth, notifications, file pickers and settings come with it; scriptable window rules. **Hyprland:** live-reload config, but not supported in VMs (needs 3D, black-screen reports in VMware). Revisit on bare metal; the shell doesn't care. | KWin **[call, approved]** |
| Distro | **NixOS:** whole OS is one config in this repo; rebuild is one command; every change can be rolled back at boot; the laptop gets the identical system; buildable on the dev machine. Cost: learning curve; random Linux downloads are clunkier (Flatpak and AppImage still work). **Fedora KDE + setup script:** mainstream, but rollback is weaker, the script drifts from reality, and it can't be tested from the dev machine. **Arch + Hyprland:** dropped (Hyprland in VMs, rolling updates on a daily driver). | NixOS **[owner]** |
| Web panes | **A. `WebContentsView`s laid over the shell** (Electron's recommended way): agents can drive them with Playwright later. Cost: native views draw above all shell HTML, so overlays need extra work (§7.5), and pane sizes must be synced to the main process. **B. `<webview>` tags inside the React panes:** overlays and resizing just work, but Electron discourages the tag and Playwright can't see inside it. | A **[owner]** |
| Locks on native apps | **Enforce now:** windows of locked Workspaces' apps hide and won't launch; one shell launcher respects locks. **Later:** locks cover only the shell for now. | Enforce now **[owner]** |

## 6. Step 1: the base

### 6.1 Repo layout [call]
- `os/`: the NixOS flake, with `flake.nix`, `flake.lock`, `hosts/vm/` (VMware guest settings and the disk layout) and `modules/` (desktop, shell, keys, apps, VMware integration).
- `shell/`: the Electron main process and preload, in TypeScript.
- `prototype/`: stays the shell UI (the React app). It may be renamed later; not in this work.

### 6.2 Install, update, undo
- **VMware setup:** documented steps plus a `.vmx` template **[call]**:
  - UEFI, 3D acceleration on, 8 GB RAM, 4 vCPUs, a 100 GB growable disk;
  - audio output and input on, and USB 3 for the webcam;
  - the Windows user folder as a shared folder;
  - **VMware's VM encryption on**, so opening the VM asks for a password; it signs in automatically after that. **[owner]**
- **Install:** boot the official NixOS minimal ISO, then run **one command** that fetches the installer from this public repo. It partitions the disk declaratively (disko), installs the flake's `wos-vm` system, asks for the user password, and reboots into the shell.
- **Update:** a `wos-update` command pulls the repo and runs `nixos-rebuild switch`, then restarts the shell. It tracks a configurable git branch: this working branch until it's merged, then `main`. **[call]**
- **Undo:** the boot menu lists previous system versions, and `nixos-rebuild switch --rollback` does the same from a terminal. VMware snapshots are an extra safety net before big changes.

### 6.3 Desktop session
- Plasma 6 on Wayland (KWin), with SDDM auto sign-in. The Plasma panels and desktop icons are removed, and Plasma's own launchers (the Win-key menu, KRunner) are turned off in favour of the shell's launcher (§6.8). Plasma's notifications, network, Bluetooth, portals and System Settings stay. **[call]**
- The shell runs as a systemd user service that starts full screen and restarts if it crashes.
- **Recovery:** if the shell crashes 3 times within a minute, it stops restarting and the plain Plasma desktop shows a notice. **Ctrl+Alt+T** (a KWin binding) opens a terminal whether or not the shell or a lock is active. **[call]**
- **Native apps** open as normal KWin windows above the shell. Ctrl+Win raises the shell and shows Home; Alt+Tab (KWin's switcher) gets back to native windows that aren't locked away. Launching an app that's already running focuses it. **[call]**
- **Monitors:** the shell window fills the primary display. If more displays are attached, they show a plain dark background and hold native windows; the shell follows the primary display if it changes. What Workspaces do across several monitors is designed later. **[call]**

### 6.4 Keys
- In full screen, VMware grabs the keyboard, so Win goes to Linux. Windows keeps Win+L and Ctrl+Alt+Del. The VM sets `superKey: "Meta"`.
- Shortcuts reach one shortcut engine (the existing one in the UI) from three sources:
  - the **shell UI**: key events, as today;
  - **web views**: the main process intercepts shortcut keys before the page sees them (`before-input-event`) and forwards them. Pages never receive the Win-key combos;
  - **native app windows**: `keyd` turns the modifier-only gestures (Win hold, Ctrl+Win tap) into ordinary key events. KWin binds those globally and forwards them to the shell through a small local command, `wosctl`.
- Results show where the owner is looking:
  - Win+S (music), Win+Ctrl+scroll (volume) and Alt+Space (launcher) draw in the overlay window (§7.5), above any native window, without bringing the shell forward. **[call]**
  - Ctrl+Win brings the shell forward on Home. Holding Win opens the dial only on Home, as today.
- The tap and hold rules in parent spec §6.1 are unchanged.

### 6.5 Windows integration
- **open-vm-tools** in the guest.
- **Shared folder:** the owner's Windows user folder is mounted at `~/Windows` by a service running `vmhgfs-fuse`. **[call]**
- **Clipboard** (must work both ways for text):
  - The shell runs in X11 compatibility mode (`--ozone-platform=x11`). **[call]** It was picked for VMware's X11-only agent; KWin syncs X11 and Wayland copies, so it also works with the agent below.
  - VMware's tools carry the Wayland clipboard patch from [clipway](https://github.com/krisztianfekete/clipway), vendored in `os/patches/` (the risk check's fallback, §6.7). One agent runs as a user service in the Wayland session, loading only its clipboard plugin.
  - open-vm-tools' own autostart entry is hidden, so Plasma doesn't start a second, stock agent next to it.
- **Display:** the VM's resolution follows the VMware window; the scale factor is in config.
- **Audio:**
  - VMware's virtual sound card plays through Windows' default output and records from its default mic, so the headset stays managed by Windows.
  - Win+Ctrl+scroll sets the PipeWire default sink's volume. The volume HUD shows the real value, and the volume persisted in the UI store gives way to it.
- **Calls (best effort) [owner]:**
  - mic input through the virtual sound card;
  - the webcam passed through from Windows over USB while the VM uses it;
  - screen sharing from panes through Plasma's screen-capture portal;
  - Discord voice through the native app.
  - Anything that can't be made to work yet is written down, and that kind of call stays on Windows until later.

### 6.6 Apps
- `os/modules/apps.nix` lists the installed apps: Konsole, Dolphin, Google Chrome, Discord and Steam, with Flatpak enabled for anything else. The owner edits this list. **[call]**
- Every app has a Workspace tag (parent spec §9.3). New installs default to Personal. Konsole, Dolphin and System Settings default to **Admin**, so they stay usable during any lock, as Admin does. **[call]**
- **Personal's app field** shows real installed Personal apps, read from their `.desktop` entries (name, icon, launch command).
  - The existing per-app tag dropdown moves an app to another Workspace.
  - The center cluster resolves Discord, Gmail and Chrome to real entries.
  - Recent-game slots stay empty until step 5 (Steam) and Phase 3 (Game Pass).
- **Web apps** such as Gmail are config entries (`name`, `url`, `workspace`) that open as a browser tab in that Workspace's session. **[call]**

### 6.7 Risk check: the first milestone
Before the rest is built, the owner installs a minimal version of the flake: Plasma, open-vm-tools, keyd, and a test Electron window in X11 mode. They check these things and report back:

| # | Check | If it fails |
|---|---|---|
| 1 | KWin is compositing on VMware's 3D driver (not software rendering), and animations are smooth | software rendering with reduced effects |
| 2 | In full screen, the Win key reaches Linux | blocker: rethink the key path |
| 3 | Text copy-paste works both ways, from the test window and from Konsole | patched guest tools |
| 4 | The shared folder is visible | fix the mount |
| 5 | Sound plays, and the mic records | calls stay on Windows for now |
| 6 | The webcam shows up in the test window | calls stay on Windows for now |
| 7 | Signing in to Google, the work Microsoft account and the university account works in the test window | that service falls back to Chrome (§7.2) |

The results decide the fallbacks and are written into this doc.

**Results (2026-12-15), first run on the owner's PC:**

| # | Result | What changed |
|---|---|---|
| 1 | KWin composites on VMware's SVGA3D driver: pass. But Electron drew in software (`gpu_compositing=disabled_software`, WebGL off), and the owner found the UI slow and rough. | Chromium's GPU blocklist is turned off in the shell and the risk check; the risk check gained a GPU details button. Re-check. |
| 2 | Pass. | — |
| 3 | Fail both ways. Cause: NixOS only installs and starts VMware's user agent (`vmware-user`) for X11 sessions, and Plasma 6 here is Wayland-only, so it never ran. | The agent is installed anyway and runs as a user service in the graphical session, through Xwayland. Re-check; the patched guest tools stay the fallback. |
| 4 | Fail (`ENODEV`). Cause: the fstab entry needed a `mount.fuse` helper the system doesn't have (only `mount.fuse3`). | A service runs `vmhgfs-fuse` directly and retries until VMware's tools are up. Re-check. |
| 5 | Pass. | — |
| 6 | Pass. | — |
| 7 | Google refused sign-in ("this browser or app may not be secure"), even with Electron's tokens dropped from the user agent. The other sign-ins passed. | The risk check gained a "Google (as Firefox)" button. If that works, the shell uses it for Google sign-in; if not, Google falls back to Chrome (§7.2). |

Checks 1, 3, 4 and 7 are re-run after updating the risk-check build.

**Second run (2026-12-15), after those fixes:**

| # | Result | What changed |
|---|---|---|
| 1 | Better, but the frame rate is still poor. | Waiting on the GPU details page and the host's GPU setup. Reduced effects stays the fallback. |
| 3 | Copying from the VM to Windows works; pasting from Windows into the VM doesn't. Also found: open-vm-tools ships an autostart entry that Plasma runs as a second, stock agent. | Fallback applied: the clipway Wayland clipboard patch, one agent with only its clipboard plugin, the stock autostart entry hidden (§6.5). Re-check. |
| 4 | Still `ENODEV`. `vmhgfs-fuse` never returns that, and the built system mounts nothing else on `~/Windows`, so the VM likely still runs the old automount, or VMware isn't sharing the folder. | Diagnosing on the VM: the service's status, what's mounted on `~/Windows`, and VMware's shared-folder settings. |
| 6 | No camera found (the first run counted it as a pass). | Deferred by the owner; calls stay on Windows for now. |
| 7 | Refused presenting as Firefox too. | Fallback applied: Google sign-in opens in the Workspace's Chrome (`system.chromeOnly`, §7.2). |

### 6.8 Locks on native apps and the launcher [owner + call]
- **Lock In** (School, Work, Design): windows of apps tagged to any other Workspace hide and can't be launched until the timer ends. Admin-tagged apps stay available.
- **Lock Out** (Personal, Shopping): windows of apps tagged to that Workspace hide and can't be launched until the timer ends.
- Windows that open by other routes (a link from Discord opening Chrome) are hidden too, if their app is locked.
- When the lock ends, hidden windows come back where they were.
- Enforcement is a KWin script that the shell drives. The shell knows the lock state and the app tags, and KWin knows the windows, matched to apps by their `.desktop` entry. Alt+Tab skips hidden windows.
- **Launcher:** Alt+Space opens a search box in the overlay window (§7.5) listing every installed app and web app that isn't locked, with its Workspace. Enter launches the app. This is the only launcher besides Personal's app field, so apps tagged to any Workspace stay reachable.

## 7. Step 2: real browser panes

### 7.1 Window model [call]
- **One full-screen Electron window** holds the shell UI (the existing React app) and every web view.
- A Workspace is the set of views shown while it's active. Switching Workspaces hides one set and shows another, so it's instant and keeps page state.
- A second, transparent **overlay window** sits above everything, including native app windows (§7.5).
- The shell UI loads from bundled files over a custom `app://` scheme. Only the shell UI and the overlay window get the `wos` bridge; web pages never do.

### 7.2 Web views
- **Which panes become real:** every `browser` pane and browser tab, the Work browser tab (`workTabs`), and the Work email pane (Outlook on the web in the Work session; agents still never read it). **[call]**
- **`WebPane` component:**
  - It reports its on-screen rectangle and visibility to the main process, which places the view to match, including during pane resizing.
  - In a plain browser (`npm run dev`, Vitest, the smoke script) it shows today's placeholder, so the prototype keeps working without Electron.
- **Browser controls in each pane** **[call]**:
  - the existing tab strip, with titles and favicons;
  - address bar, back, forward and reload, plus a loading indicator;
  - keys: Ctrl+L (address), Ctrl+R (reload), Alt+←/→ (back and forward), Ctrl+F (find), Ctrl+= / Ctrl+- / Ctrl+0 (zoom);
  - an **"Open in Chrome"** button.
- **Sign-in:**
  - Panes identify themselves as ordinary Chrome, so services that block embedded browsers let them sign in. **[call]**
  - A service that still refuses (risk check #7) opens in Chrome instead, with **one Chrome profile per Workspace**, so sign-ins stay separate there too. **[owner + call]**
    - `system.chromeOnly` lists those hosts; it starts with `accounts.google.com`, since Google refused (§6.7).
    - A pane that navigates, redirects or pops up to a listed host (or a subdomain) opens it in the Workspace's Chrome instead, and stays where it was. So Google services sign in, and are used, in Chrome. **[call]**
  - The owner types passwords and approves second factors on their phone; nothing stores passwords.
- **Links that open new windows:**
  - Ordinary new-tab links open a new tab in the pane (panes with a tab strip), or a new Workspace tab where `allowNewTabs` is on. Otherwise they navigate in place.
  - Sign-in pop-ups (`window.open` with size features) open as real small windows in the same session, so Microsoft and Google sign-in flows work.
- **Downloads** go to `~/Downloads`, except Work's, which go to `~/Downloads/Work`. A toast with "Show in folder" follows. **[call]**
- **Site permissions:** camera, microphone, screen share and notifications are asked through a shell prompt and remembered per site per Workspace. **[call]**
- **URLs:**
  - Browser panes get a `url` config field; real URLs go in `local.json`.
  - Each pane reopens at its last URL after a restart. **[call]**
- The Shopping tab's right-click "Send to agent" passes the real page URL and title.

### 7.3 Sessions
- **One persistent session per Workspace** (`persist:ws-<id>`), kept on disk like a normal browser, so sign-ins survive reboots.
- **Work** gets its own session too, fully persistent like a normal browser. **[owner]** The parent spec's "no email content is persisted" rule is about agents, memory and logs, not the browser's own storage. Nothing from Work is shared with other Workspaces or synced anywhere.
- Pop-ups and new tabs inherit their opener's session.

### 7.4 Sleeping
- The visible Workspace's views are always awake.
- **Never sleep [call]:**
  - email panes (`keepAwake: true` by default in config);
  - any view that's playing sound, or using the camera, mic or screen share.
- Other Workspaces' views are throttled at once. After `sleepAfterMin` (default **10**) they're closed, and they reopen at their last URL when you return. The page reloads, but sign-ins are kept. **[call]**
- Under memory pressure, the least recently used Workspace sleeps first. The builder picks the threshold.

### 7.5 Overlays [call]
Native web views draw above all shell HTML, and native app windows draw above the shell window. Two techniques handle this.
- **Modal states freeze:** the lock menu, the prereq and loading blur, context menus and dialogs. Each affected view is swapped for a screenshot in the shell UI (blurred where the spec blurs) until the state ends.
- **The overlay window** holds everything that floats and stays live:
  - which overlays: the music overlay, Workspace pop-ups, toasts, the volume HUD, the launcher (§6.8), and tooltips that overlap a pane;
  - placement: it's a transparent, always-on-top window over the primary display, set by a KWin rule;
  - input: it takes input only inside the boxes of the overlays currently shown (its window shape), so everything outside them stays clickable, both web pages and native apps;
  - state: it runs the same UI bundle in an overlay mode and shares state with the shell UI. The builder picks the sync mechanism.
- Home and the dial have no web views, so they stay in the shell UI.

### 7.6 Security
- Web views:
  - are sandboxed;
  - have no Node access and no preload;
  - run with context isolation;
  - can't navigate to the shell's `app://` origin.
- The `wos` bridge is narrow and typed. Only the shell UI and the overlay window get it.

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
  - browser and email panes: `url`, `keepAwake`
  - system: `demo`, `sleepAfterMin`
  - top level: `webApps`
- App tags stay in the UI store, as in the prototype.
- Step 3 replaces this with the git-backed config folder.

## 10. Testing

**On the dev machine:**
- Vitest for the UI, and for the main process's logic, which is kept in plain functions: view bounds, the sleep policy, session naming, the new-window policy, key forwarding, and the lock rules for native apps (which windows hide, which apps the launcher offers).
- Electron end-to-end tests under Xvfb with Playwright's Electron support, against local test pages (no real sites). They cover:
  - views match pane rectangles, including after a resize;
  - sessions are isolated (a cookie set in School isn't visible in Work);
  - new-tab and pop-up handling;
  - sleep and wake, and the never-sleep cases;
  - shortcuts fire from inside a focused web view;
  - modal freeze, and overlay-window input limited to overlay boxes.
- `nix build` of the shell package and the full `wos-vm` system, and `nix flake check`. The KWin script's logic is kept in a testable function, with the KWin glue thin.

**On the owner's PC:** the risk check (§6.7), then the acceptance checklist (§11). Each run is reported back.

## 11. Acceptance checklist (owner, on the PC)

1. New VM to shell via the documented steps and one install command; opening the VM asks for its encryption password.
2. After a reboot, the VM lands in the shell with no sign-in prompt.
3. On Home, Win hold opens the dial. Ctrl+Win returns Home from a web page and from Konsole. Win+S shows the music overlay over Konsole without hiding it.
4. School's LMS pane, Design's GitHub tab and the Work email pane show the real sites. Signing in to one Workspace doesn't sign in another, and sign-ins survive a reboot.
5. Text copied in Windows pastes into a web pane and into Konsole, and the reverse works too. Windows files open from `~/Windows`.
6. Discord, Steam and Chrome launch from Personal's app field, and any app launches from Alt+Space.
7. During a School Lock In, Discord's window disappears, can't be launched, and can't be reached with Alt+Tab; Konsole still works. It comes back when the lock ends.
8. Win+Ctrl+scroll changes the real volume.
9. With three Workspaces opened and left for 10 minutes, the background ones sleep and come back signed in, except the Work email pane, which stays awake.
10. A deliberately broken update is undone by picking the previous version at boot.
11. The music overlay, opened over a web pane, leaves the rest of the page clickable.
12. Best effort: a Discord voice call and a meeting in a pane, with mic and camera. Anything that fails is written down.

## 12. Left to the builder

- Electron version: current stable. The VM runs nixpkgs' Electron, and development uses npm's, on the same major version.
- Build tooling for the main process and preload.
- The shape of the IPC messages.
- The overlay window's state-sync mechanism.
- Exact keyd and KWin wiring, including how windows are matched to apps.
- Disk layout details.
- The memory-pressure threshold.
- How the "sample" tag and the launcher look (minimal; the visual makeover comes later).
- How `wosctl` talks to the shell (a local socket or D-Bus).

## 13. Calls made (for the owner's review)

- VM defaults: 8 GB RAM, 4 vCPUs, 100 GB disk; audio in and USB 3 on.
- Repo layout: `os/`, `shell/`, and `prototype/` kept as the UI.
- `wos-update` tracks this working branch until it's merged.
- Plasma kept underneath, with its panels and launchers removed; Ctrl+Alt+T terminal and a crash fallback to plain Plasma.
- Native apps as normal windows above the shell; Alt+Tab to reach them.
- Extra monitors show a plain background and hold native windows, until a multi-monitor design.
- Win+S, volume and the launcher draw over native windows without bringing the shell forward.
- `~/Windows` shared folder; the shell in X11 mode for copy-paste.
- Starting app list, plus Flatpak. Konsole, Dolphin and System Settings tagged Admin so they survive locks.
- Lock enforcement on native windows by app tag; Alt+Space launcher as the one place to launch any app.
- Web apps as config entries.
- One full-screen window plus an always-on-top overlay window, instead of one window per Workspace.
- The Work email pane becomes real Outlook on the web, in the Work session.
- Pane browser controls and keys (§7.2), including "Open in Chrome".
- Panes identify as ordinary Chrome; one Chrome profile per Workspace for the fallback.
- Work downloads in `~/Downloads/Work`.
- Permission prompts remembered per site per Workspace.
- Background views sleep after 10 minutes; email panes and anything using sound, camera, mic or screen share never do.
- Modal states freeze to a screenshot; floating overlays live in the overlay window.
- `demo` switch off in the real shell; "sample" tags on mocked panes.

## 14. Changelog

- **2026-12-15 (risk check, second run):** results recorded in §6.7. Google sign-in now opens in the Workspace's Chrome (`system.chromeOnly`, §7.2). VMware's tools carry clipway's Wayland clipboard patch, with one agent in the Wayland session and the stock autostart entry hidden (§6.5). The shared folder and the frame rate are still being diagnosed; the webcam is deferred.
- **2026-12-15 (risk check):** first results recorded in §6.7. Fixes: VMware's clipboard agent now starts in the Wayland session, the shared folder mounts through a service, and Chromium's GPU blocklist is off. Google sign-in is re-tested presenting as Firefox before falling back to Chrome. The VM template gained PCIe slots, without which VMware wouldn't start it.
- **2026-12-14 (review):** fixes from the final review:
  - if the shell's window closes or its UI crashes, the shell exits so the service restarts it;
  - a `local.json` that's broken at start-up keeps the last good config instead of the demo defaults;
  - web panes get a right-click menu (links, images, text fields, selected text, back/forward/reload);
  - PDF export from notes saves to `~/Downloads` inside the shell; downloads from the UI land there too;
  - a remembered Block shows a toast with "Ask next time", so a blocked site can be asked again;
  - a link or file dropped on the shell itself (not a pane) no longer replaces the shell;
  - extra hardware checks A–D added to `os/ACCEPTANCE.md`.
- **2026-12-13 (build):** steps 1–2 built. Changes from the plan, found while building:
  - Plasma reads global shortcuts only from the user's own file, so they're written there at each sign-in, not in `/etc/xdg`;
  - the shell's window class comes from its package name, so the Nix wrapper launches the app folder;
  - the Alt+Space launcher is its own window (the overlay can't take keyboard focus), with its own KWin rule;
  - risk-check results are still pending; the acceptance checklist is in `os/ACCEPTANCE.md`.
- **2026-12-13 (plan):** approved; builder's rulings made while planning (details in the plan's Global Constraints):
  - a small keys daemon reading raw input replaces keyd, KWin bindings and `wosctl`;
  - the overlay window shares the UI's state directly (same-origin child window), with no sync;
  - `webApps` sits under `system`;
  - launching an app that's already running relies on the app's own single-instance behaviour;
  - the flake sits at the repo root;
  - display scale is `system.uiScale`;
  - known gap: Win+Ctrl+scroll over a native app may also zoom that app.
- **2026-12-13:** owner's answers to the builder check:
  - locks apply to native apps now, with an Alt+Space launcher;
  - the Work session is fully persistent, like a normal browser;
  - VMware VM encryption on;
  - passwords are typed, second factors on the phone, Chrome as the sign-in fallback;
  - one monitor now, more later;
  - calls in the VM, best effort.

  Also: overlays move to an always-on-top window, and some views never sleep.
- **2026-12-10:** first draft.
