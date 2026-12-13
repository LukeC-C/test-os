# Workspace OS — Design

**Status:** v0.6 (2026-12-13). v0.2 approved; v0.3 and v0.4 add the owner's prototype feedback; v0.5 and v0.6 add the Phase 2 decisions. Living document: new requirements are added here as they arrive (see [Changelog](#14-changelog)).
**Working name:** "Workspace OS" (placeholder until the owner names it).

This repository is public. Organization and service names are kept generic here; the real names live in a git-ignored local config file (§5.3).

Sketches are in [`sketches/`](sketches/). They show **layout and function only**. Do not derive a style guide from their icons, colors or line work.

Markers used below:
- **[owner]**: decided by the owner.
- **[call]**: Claude's proposal; all calls so far are approved by the owner. New ones are listed in [§13](#13-calls-made).
- **[open]**: still needs an answer ([§12](#12-open-questions-and-decision-log)).

---

## 1. Intent

A personal Linux desktop that replaces Windows 11 on the owner's main PC without losing anything they do today. What sets it apart: work is split into focused **Workspaces** (School, Work, Personal, Design, Shopping, Calendar, Admin). Each Workspace is a browser-like window with a dashboard Home tab and its own AI agents. The whole system can be reshaped while it runs, so it can be iterated on quickly. **[owner]**

Things that only run on Windows, including Game Pass games, go in a Windows VM. **[owner]**

## 2. Goals, non-goals, anti-goals

**Goals**
1. Daily use continues with no loss compared with Windows: apps, files, Outlook, Game Pass, phone link, peripherals.
2. Focus: one Workspace per kind of task, with Lock In / Lock Out timers.
3. Live reconfiguration: everything outside a small core can be changed while running, and every change can be reverted.
4. Agents take over routine monitoring (due dates, email, calendar, admin chores) and do work on request.
5. Fast, keyboard-first navigation (home key, dial menu, global shortcuts).

**Non-goals (for now)**
- The laptop. It comes later and will run the same system. **[owner]**
- Phone calls on the PC. **[owner]**
- Themes other than the base dark one. Planned for, not built. **[owner]**
- The Personal side drawer contents (TBD). **[owner]**
- A way to break out of a lock early. **[owner]**

**Anti-goals: failures even if everything technically works**
- Agents that are noisy: walls of text, unrequested popups, chatter outside the agent bar, chatbox and notification stack.
- A change that breaks the system and can't be undone.
- Background agent work that burns through the Claude plan's usage limits (the owner is on **Pro**, so this is a hard constraint).
- Work information persisted, reused or mixed into other Workspaces. The one exception is calendar events. **[owner]**
- More friction than Windows for everyday tasks.

## 3. Constraints

| Area | Constraint |
|---|---|
| Hardware | Desktop: Ryzen CPU with integrated graphics, AMD discrete GPU, **16 GB RAM**, two drives (one with ~800 GB free). Windows 11 today. One monitor today; more will come, so nothing may assume exactly one. **[owner]** |
| RAM budget | The shell, browser panes, agents and a Windows VM all share 16 GB. Windows 11 needs 6–8 GB to be comfortable, and more for games. Background panes must sleep. 32 GB recommended for Game Pass in the VM. |
| Claude usage | **Pro plan.** Agents run through the Agent SDK / `claude -p` on the owner's plan login (personal use only), which draws from the plan's 5-hour and weekly limits. Pro limits are the tightest available, so agents spend usage only on judgment calls (§8.1). Sharing the system with others would require an API key. |
| Accounts | The university and work Microsoft 365 tenants may block third-party apps and require MFA. MFA is always done by the owner, on their phone. The owner types passwords themselves (no password manager). **[owner]** |
| Spotify | The owner has Premium. Since Feb 2026, Development-Mode apps need the owner to have Premium, allow at most 5 users, and get a reduced set of endpoints. |
| Google | A self-made OAuth client left in "Testing" status gets refresh tokens that expire after 7 days; publish it as "In production" for personal use. |
| Repo | This code repo is **public**, so specifics are kept out of it. Agent memory and config sync go to a **separate private state repo** (§5.3). |

## 4. Phases

| # | Phase | Outcome |
|---|---|---|
| 0 | Design | This document. ✅ |
| 1 | **Web prototype** | The UI and interaction model in a browser, with mocked data and mocked agents. Scope in [§11](#11-phase-1-web-prototype-scope). |
| 2 | VM build | Linux plus the real shell and real agents, in a VM on the current Windows 11. Rebuildable from scripts. The owner **lives in it day to day**. **[owner]** Built in five steps: base, real browser panes, config in git, real agents, real data. Steps 1–2: [design](2026-12-10-phase2-base-and-panes-design.md). |
| 3 | Bare metal | Linux on the second drive (Windows stays bootable as a safety net). Windows 11 runs in a VM with the AMD card passed through for Game Pass, and Linux uses the integrated graphics. Full backup first. |
| 4 | Devices | Laptop, Tailscale, Syncthing, LocalSend, Tether (iPhone). |

---

## 5. Architecture

### 5.1 Shell: Approach A, a web-tech shell (chosen) [owner]

- The shell is a full-screen Electron app running on KWin (Plasma 6, Wayland) on NixOS, in a VMware VM for Phase 2. **[owner + call]** Hyprland can be revisited on bare metal.
- The app is one full-screen window. Each Workspace is a set of views in it, shown while that Workspace is active. Its panes and tabs are web views (`WebContentsView`). **[owner + call]**
- Each Workspace gets its **own browser session partition**, so logins, cookies and storage are separate per Workspace.
- Agents drive the browser views through the Chrome DevTools Protocol (Playwright).
- The compositor handles native apps (Steam, Discord, terminal), the Windows VM window, global hotkeys and overlay layers.
- **Trade-offs accepted:**
  - It uses a lot of RAM, so background views sleep.
  - Native apps open as normal windows over the Workspace instead of inside a pane.

**Considered and not chosen:**
- B. A native shell (Quickshell/QML): lighter, but the prototype would be thrown away, and tabs and per-Workspace sessions would need custom glue.
- C. A customized KDE Plasma: the dial, agent bubbles and tab model would all be heavy custom widgets.
- Writing a compositor from scratch: far too large.

### 5.2 Agent runtime [call]

- **Claude Agent SDK** (TypeScript) running locally on the owner's Claude plan login.
  - It gives local tools (browser through Playwright/CDP, files, bash), sessions, hooks, skills and MCP plugins.
  - The Admin agent is effectively Claude Code with system access.
- **Rejected:**
  - Managed Agents: the sandbox is hosted by Anthropic, so agents couldn't reach the local sessions and files, and it bills the API rather than the plan.
  - The raw Messages API: it would rebuild what the Agent SDK already provides.
- **Model:** the current top Claude Opus model for every agent; the exact model ID lives in config, not in this doc. **[owner]** Each agent's Low / Medium / High maps to the API `effort` setting (`low` / `medium` / `high`). Effort is always set explicitly rather than left to the model's default (`medium`).

### 5.3 Live reconfiguration and state

**Core (not changed at runtime):**
- the compositor
- the shell runtime
- the agent host (supervisor)
- the config loader
- the secrets store
- safety rules: lock enforcement, Admin always reachable, confirmation for destructive actions

**Everything else is config files in git [call]:**
- Workspaces: panes, layout, tabs, prereqs
- agents: prompt, effort, schedule, plugins, permissions, memory setting
- shortcuts
- theme tokens
- music overlay settings

**How changes apply:**
- Saving a file hot-reloads it.
- Every change is a commit, so one click reverts it.
- If the shell fails to load a new config, it automatically reverts to the last good one.
- The Admin agent makes changes through this same path.

**Where state lives [owner + call]:**

| What | Where |
|---|---|
| Code, generic default config | this public repo |
| Real names, account labels, personal overrides | `config/local.json`, which is **git-ignored** and merged over the defaults at load |
| Agent memory and live config | a **separate private GitHub repo**, synced by Admin. That's why GitHub is a prereq for every agent Workspace. Work agents keep no memory, so nothing from Work is synced. |
| Secrets | the OS keyring, never git |

---

## 6. Global shell and navigation

### 6.1 Home screen and dial ([sketch 1](sketches/1-home-dial.png))
**Home screen**, a plain dark background with: **[owner]**
- a **clock** at the bottom left
- the **agent notification stack** at the bottom right: newest at the bottom, growing upward
  - at most 4 shown, the rest summarized as "+N"
  - clicking one opens the agent's Workspace
  - dismiss with a click or swipe **[call]**
  - when the music overlay is visible, the stack sits above it **[call]**
- a **low-profile open-workspaces indicator** at the top left: one small, dim mark per open Workspace (its initial or icon), with the last-used one brighter. Clicking a mark switches to it. **[call: look]**

**Ctrl+Win** goes to Home from anywhere. **[owner]** It fires when the keys are released, and only if nothing else (scroll or another key) happened while they were held. **[call]**

**Dial:** on Home, holding **Win** opens it. **[owner]**
- It opens after about 200 ms of holding Win alone. Pressing any other key during the hold cancels it. **[call]**
- Layout: one orb per Workspace orbiting a center orb. Sizes: center smallest, unhovered orbit orbs medium, hovered orb large. **[owner]**
- **Already-open Workspaces glow.** **[owner]**
- Locked-out or unavailable Workspaces are dimmed and can't be chosen. **[call]**
- Hover uses invisible sectors: rays from the screen center split the screen into one wedge per orb, and the orb whose wedge holds the pointer is hovered. A hover shows as soon as the dial opens, without moving the mouse. **[owner]**
- Sector edges are sticky: the highlight moves on only once the pointer is clearly into the next sector, so it never races ahead of the cursor. **[owner + call]**
- A small zone round the center hovers the center. Releasing Win opens or switches to the hovered Workspace. Releasing over the center cancels. **[call]**

One instance per Workspace. **[call]**

### 6.2 Workspace window
- Browser-like. The top bar has the **Home tab** (house icon) pinned at the left, then the tabs. **[owner]**
- The Home tab is the dashboard drawn in each sketch:
  - small tasks are handled right there
  - big tasks open new tabs in the same window **[owner]**
- Panes can be resized in both directions and their neighbors fill the space. Layout is saved per Workspace, with "reset to default". **[owner + call]**
- **Prereq check** when a Workspace opens: on a failure, the Workspace blurs and a small browser window opens to fix it. **[owner]**
- **Loading:** the same blur, with a 3-dot loader and text naming what's being worked on. **[owner]**
- **Shortcut tooltips:** hovering a button that has a shortcut for 1 second shows the shortcut. **[owner]**

### 6.3 Lock In / Lock Out [owner]

| Workspace | Lock type |
|---|---|
| School, Work, Design | **Lock In**: only this Workspace can be used until the timer ends; all others are disabled |
| Personal, Shopping | **Lock Out**: sends the user to Home; this Workspace can't be opened until the timer ends |
| Calendar, Admin | none |

- **Ctrl+Win+L** opens the **lock menu** while you're in a Workspace that has a lock type. Elsewhere it does nothing. **[owner]**
- **Lock menu:** shows the lock type, with timer presets of 25, 50 and 90 minutes plus a custom time, and a Start button. During an active lock it shows the time remaining. A lock toggle in the top bar opens the same menu. **[call]**
- **No override:** a lock can't be ended early. **[owner]**
  - Admin stays reachable during Lock In, as the recovery path for a broken system. It can fix things but can't end the lock. **[call]**
  - Locks survive a restart of the shell: the end time is stored. **[call]**
- Agents in locked Workspaces keep running. Their notifications are queued until the lock ends. **[call]**
- Locks apply to native apps too, by each app's Workspace tag: their windows hide and they can't be launched until the timer ends. Admin-tagged apps stay available. **[owner]** Details in the [Phase 2 steps 1–2 design](2026-12-10-phase2-base-and-panes-design.md#68-locks-on-native-apps-and-the-launcher-owner--call).

### 6.4 Global shortcuts [owner]

| Keys | Action |
|---|---|
| Ctrl+Win (tap) | Go to Home |
| Win (hold, on Home) | Dial menu |
| Ctrl+Win+L | Lock menu (in a Workspace with a lock type) |
| Win+Ctrl+scroll | System volume (anywhere) |
| Win+S | Toggle the music overlay (slides in from off-screen to the bottom right) |
| Win+P | Play / pause |
| Win+[ / Win+] | Previous / next track |

Windows-key note: inside a VM or a browser, Windows itself grabs the Win key (Start, Win+S search, Win+P projection, Win+L lock). See §11 for how the prototype handles this.

### 6.5 Music overlay (Spotify)
- Hidden by default and available on every screen. **[owner]**
- **Cover art** of the current playlist or album: **[owner]**
  - scroll on it to cycle shuffle modes (off → on → repeat playlist → repeat track **[call]**)
  - middle-click to fade into a watch-style honeycomb grid of saved playlists and albums, with the most-used nearest the center
- Controls: play/pause, next, previous, with the shortcuts in §6.4. **[owner]**
- **Feasibility:**
  - Spotify Web API, available because the owner has Premium. Fallback for playback control: MPRIS from the desktop Spotify client.
  - "Most used" is counted locally from listening history, because Spotify gives no play counts.
  - Playlist folders are likely not exposed by the Web API; verify in Phase 2.
  - Check the exact Development-Mode endpoint list in Phase 2.

---

## 7. Visual design

- Modern dark, sharp, with a small corner radius (about 4 px). **[owner + call]**
- Type: a mix of serif and monospaced fonts per role (titles, subtitles, body, data). Specific fonts are to be decided once a visual direction emerges. **[owner]**
- Everything is built on **design tokens** (color, type, radius, spacing) so themes can be added later. **[owner + call]**
- No style guide derived from the sketches. **[owner]**
- Personal, the music overlay and Admin get a visual makeover once prototyping ends. **[owner]**

---

## 8. Agents

### 8.1 Model
- Every agent has: name, icon, Workspace, job, model, effort, escalation rule, plugins (skills / MCP servers), memory on/off, schedule, and permissions (which browser views, folders and tools it may use). All of this lives in config (§5.3).
- **Agent icons:** large pucks on an air-hockey table. They start at random spots in their pane, glide slowly, and bounce off the pane's edges and each other. Drag one to shove the others, or fling it. A click without a drag still addresses the agent. **[owner]**
- **Speech bubble:** appears only when something notable happens (≤ 8 words), then clears after a few seconds. An idle agent, or one doing routine work, says nothing; routine work goes to Admin's logs. Agents produce no other visible output. **[owner]**
- **Chatbox:** the only place agents speak in full, to the user and to each other. Agents can make plans together there and carry them out elsewhere. **[owner]**
- **Notifications:** short items in the Home stack (§6.1), and the Workspace-level popups listed in §9.
- **Addressing:** @mention, or click an agent's icon, which inserts `@name` and focuses the input. **[owner]**
- **Effort escalation:** an agent moves to High when it starts flagged work (for example "assignment work"). It announces the switch in the chatbox, and it starts either when the user asks or when the user accepts the agent's proposal. **[call]**
- **Schedules:** background checks run on a timer. If the machine was off, they run at the next boot. **[call]**
- **Usage discipline on Pro [call]:**
  - Agents are **idle by default**. Background checks are plain code (feeds, page diffs, APIs) and **wake the model only when something new appears**.
  - Daily checks are batched into one window.
  - Near the 5-hour or weekly limit, background work pauses and Admin says so. Interactive work comes first.
  - Possible extra savings: Q-A in §12.

### 8.2 Admin agent [owner]
- A local **Claude Code** instance with system access (Opus 5.5, High).
- **Responsibilities:**
  - set up, start, stop and restart other agents
  - pass messages between agents; cross-Workspace messages go through Admin
  - keep sign-ins fresh
  - read the plan usage figures
  - sync agent memory and config to the private state repo
  - edit config
- **Sign-ins [call]:**
  - Admin periodically reloads each service in its Workspace's session.
  - If a session can't be refreshed, the owner is prompted.
  - No passwords are stored by agents. The owner types passwords themselves and approves MFA on their phone. **[owner]**
- Changes to the core, and destructive actions, need the owner's confirmation. Admin can't end locks. **[call]**

### 8.3 Safety rules for every agent [call]
- Web pages and emails are untrusted input. Agents never take outbound or destructive actions based on them (send, buy, delete, change settings) without the owner's confirmation.
- Each agent can only drive its own Workspace's browser views and folders.

---

## 9. Workspaces

The numbers match the blue numbers in each sketch.

### 9.1 School ([sketch 2](sketches/2-school.png))
**Prereqs:** Claude, GitHub, university LMS, student records portal, university email (Microsoft 365). **[owner]**

1. **Agents** (Opus 5.5, Medium; High during assignment work): **[owner]**
   - **One per current class.**
     - Daily: scan the class's LMS stream for upcoming graded work and cancelled classes.
     - First run: read the syllabus for all of the year's important dates. Those go to the Todo list and, through Admin, to Calendar.
     - Writes and maintains that class's notes and materials.
     - The class list is detected at first run and the owner confirms it. **[call]**
   - **Records-portal agent:** every 2 weeks, check for new payments due, class changes and exam times.
   - **Email agent:**
     - First run: read the inbox to learn what normal mail looks like.
     - After that: report only non-spam mail, as a popup in the Workspace's bottom right.
2. **Todo list**, sorted by due date, with colored markers:
   - dark red: due today or overdue
   - light red: due in 1–3 days
   - yellow: due in 4–7 days
   - green: more than a week away
3. **Notes**, one entry per class. Clicking one opens a tab with:
   - the agent's notes and materials folder for that class
   - the ability to create and edit notes (the owner's and the agent's)
   - export (Markdown, PDF and DOCX at minimum)
4. **Chatbox.**
5. **Browser**, front-facing, shared by agents and the user. Background checks use hidden views.

**AI-use authorization [owner]:**
- Every assignment carries an **"AI allowed"** flag, **on by default**.
- The owner switches it off for assignments where AI isn't allowed.
- Agents won't do assignment work on an item whose flag is off. They can still track it.
- The flag shows on the Todo item.

**Feasibility:**
- The LMS (Brightspace-type) offers a **calendar (iCal) feed**: a cheap, reliable source of due dates. Agents use browser reading only for announcements and the syllabus.
- The records portal needs browser automation, which breaks when its pages change.
- University email: Outlook on the web in the Workspace's session. API access may be blocked by the university tenant.

### 9.2 Work ([sketch 3](sketches/3-work.png))
**Prereqs:** Claude, GitHub, work email (employer's Microsoft 365) + MFA code entered by the owner. **[owner]**

1. **Two agents:** **[owner]**
   - General questions about the employer (policies, procedures) plus email admin and search (Medium).
   - Personal work-related programming and design projects (High).
2. **Chatbox.**
3. **Browser** for agent 1 and **project space** for agent 2. When both are in use, browser-style tabs switch between them. The project space is a file tree plus editor; it could embed VS Code for the web. **[owner + call]**
4. **Work email: view-only.** **[owner]** No agent reads it until the owner confirms that the employer's rules allow outside AI tools on that mail.

**Rules:** **[owner]**
- **Nothing from this Workspace is saved to memory.**
  - Memory is off, agents and logs persist no email content, and logs are redacted.
  - The Work browser session itself is kept on disk like a normal browser, so sign-ins survive reboots. **[owner]**
  - The Workspace has its own session partition.
- The one thing shared outside it: **calendar events (date, time and title only)**, sent to Calendar.

### 9.3 Personal ([sketch 4](sketches/4-personal.png))
**Prereqs:** Discord, Steam, Google, Xbox. Other sign-ins are prompted when an app needs them. **[owner]**

1. **App field:** every installed app tagged "Personal". New installs default to Personal, and a dropdown moves an app to another Workspace. **[owner]**
   - **Center cluster (fixed):** Discord, Gmail, Chrome and the 3 most recently played games from Steam and Game Pass.
     - Steam recency is read from local Steam data.
     - Game Pass recency is tracked by the launcher. **[call]**
   - **New random groups every time the Personal Home tab opens [owner]** (how it works is a **[call]**):
     1. Shuffle all the other apps, then split them into groups of 2–6 (random sizes).
     2. Give each group a random icon scale between 0.75× and 1.35×, with icons inside a group packed in a loose hexagonal cluster.
     3. Place each group at a random spot that doesn't overlap the center cluster, other groups or the drawer handle (rejection sampling with padding), spreading groups outward from the center.
     4. The layout stays fixed while the tab is open, so nothing moves under the cursor. It reshuffles the next time the tab opens.
2. **Side drawer**, opened by an arrow, that slides out from the edge. Contents: "TBD". **[owner]**

- No agent.
- **Game Pass games [owner]:**
  - They run in the Windows VM with the AMD card passed through (Phase 3).
  - Each game appears as an app icon that launches into the VM. The Xbox sign-in happens inside the VM.
  - Caveats:
    - With 16 GB RAM, the VM gets about 8 GB while gaming, and other Workspaces' views sleep.
    - A few anti-cheat titles refuse to run in VMs.

### 9.4 Design ([sketch 5](sketches/5-design.png))
**Prereqs:** Claude, GitHub. **[owner]**

1. **Agents** (all Opus 5.5, High): **[owner]**
   - code creation
   - visual design
   - debugging and code analysis
2. **Chatbox.**
3. **Ideas board:** the user, and agents with permission, add and remove notes. **[owner]**
   - Status colors: green = completed, yellow = in progress, orange = stuck or waiting on the user, red = not started.
   - Agent changes need approval unless a standing permission is on. **[call]**
4. **GitHub** in a browser tab. **[owner]**

### 9.5 Shopping ([sketch 6](sketches/6-shopping.png))
**Prereqs:** Claude, GitHub. **[owner]**

The Workspace also works as an ordinary browser. **[owner]**

1. **New-tab button** in the top bar.
2. **Agent:** knows clothing types and stores, and analyzes images. Medium normally, High while searching for clothes. **[owner]**
3. **Chatbox.**
4. **Interested list:** **[owner]**
   - Add an item by right-clicking a browser tab → "Send to agent". The agent pulls the product name, store and **price before shipping and tax**, and the item is added.
   - The agent can also add things it finds.
5. **Wardrobe:** add and view photos of clothes the owner already has. The agent uses them when suggesting items. **[owner + call]**

### 9.6 Calendar ([sketch 7](sketches/7-calendar.png))
**Prereqs:** Claude, GitHub, Google. **[owner]**

1. **Agent** (Opus 5.5, Low): planning and talking with other agents, supervised by Admin. **[owner]**
   - Other agents send it date and time facts through Admin.
   - It adds them to the Google Calendar named **"productivity"**, which it creates at first run.
   - Events are added automatically and announced in the chatbox. Duplicates are merged. **[call]**
2. **Chatbox.**
3. **Calendar view:** Google Calendar, shown visually. **[owner]**
4. **Browser:** a general-purpose one. **[owner]**

### 9.7 Admin ([sketch 8](sketches/8-admin.png))
**Prereqs:** Claude, GitHub. **[owner]**

1. **Star button** next to Home. It opens a **terminal** tab with: **[owner]**
   - logs from every agent, Admin included, with a filter by agent
   - a shell prompt for bash commands (run as the owner's user)
2. **Admin agent and chatbox** (center). Opus 5.5, High. **[owner]**
3. **Usage ring:** Claude plan usage. Hovering shows the percentage used of the **5-hour** and **weekly** limits. **[owner]**
   - Source: Claude Code's rate-limit data (`rate_limits.five_hour` / `seven_day` → `used_percentage`, `resets_at`).
   - The ring shows "no data" when those fields are missing.
4. **Files:** a file explorer. **[owner]**

---

## 10. Platform and compatibility (from the planning conversation)

| Need | Plan |
|---|---|
| Outlook | Outlook on the web, installed as an app. Classic Outlook only via the Windows VM if ever needed. |
| Windows-only apps and Game Pass | Windows 11 VM. Apps can appear as normal windows (WinApps-style). The AMD card is passed through for games. |
| Headset | Audio and mic work. Battery, sidetone, EQ and ChatMix through HeadsetControl or Linux Arctis Manager. |
| Mouse | Works. DPI and buttons are usually stored on the mouse; Piper or OpenRGB depending on the brand. |
| Windows key | Fully remappable (compositor bindings plus `keyd`/`kanata` for hold detection). |
| iPhone | **Tether** (Bluetooth: iMessage/SMS beta, notifications, clipboard, files). LocalSend for quick transfers. No calls. |
| Devices | Tailscale, Syncthing, Deskflow, RDP/RustDesk. Phase 4. |
| Disk | Linux on the second drive. Windows stays bootable during the switch. Back up first. |

---

## 11. Phase 1: web prototype scope

**Purpose:** test the layout, navigation and interaction model, and iterate on the look, before any OS work.

**Stack:**
- TypeScript, React and Vite, run in Chromium.
- Built so it can later be wrapped in Electron without a rewrite: config-driven Workspaces, design tokens, and pane and tab models kept separate from rendering.

**Real in the prototype:**
- **Home screen:** clock, notification stack, open-workspaces indicator.
- **Dial:** hold detection, sector hover from the screen center, glow on open Workspaces, dimming of locked ones.
- **Workspace windows:** tabs, the Home tab dashboards from every sketch, resizable panes with saved layouts.
- **Lock In / Lock Out:** lock menu, timers, enforcement, persistence across reloads.
- Shortcut tooltips.
- Loading and prereq-failure blur states (simulated failures).
- **Music overlay** and its honeycomb grid (mock library).
- **Workspace content:**
  - Todo colors and the AI-allowed flag
  - Ideas board
  - Notes editor with export
  - Shopping list and wardrobe
  - Personal's random app clusters
  - Admin terminal UI (mock logs and filter) and usage ring (mock data)
- **Config:** Workspace and agent definitions as config files that hot-reload, with a local override file.

**Mocked:**
- Agents: scripted notable-event bubbles, routine lines in the Admin logs, chat replies, @mentions, click-to-mention, notifications.
- Sign-ins.
- Browser panes: placeholders, because most sites refuse to load inside an iframe. Real web views arrive with Electron.
- Spotify, calendar data and usage figures.

**Win key in a browser:**
- The prototype first tries Chromium's Keyboard Lock API in full-screen.
- Fallback: a configurable stand-in modifier (default **Alt**).
- Windows always keeps Win+L for itself.

**Done when:**
- Every sketched Workspace can be opened from the dial, with its panes in place and resizable.
- All global shortcuts work (with the stand-in key where needed).
- Locks enforce correctly and survive a reload.
- Editing a config file updates the UI live.

---

## 12. Open questions and decision log

**Open**
- **Q-A (usage on Pro).** Background scans could run on a cheaper model (Claude Sonnet 5.5 or Claude Haiku 5.5) while every interactive agent stays on Opus 5.5. That would stretch Pro's limits a lot. Keep Opus everywhere for now, and revisit with real usage numbers in Phase 2? Default until answered: Opus everywhere, as the owner specified.
- **Q-B (several monitors).** What Workspaces do across more than one monitor. Decide when a second monitor arrives; until then extra displays hold native windows only.

**Resolved (2026-12-09)**

| # | Question | Decision |
|---|---|---|
| 1 | Architecture | Approach A, the web-tech shell. |
| 2 | Repo visibility | Stays public; specifics kept generic, real names in a git-ignored local config. |
| 3 | Claude plan | Pro. |
| 4 | Work email | View-only for now. Work may share calendar events. |
| 5 | Locks | Assignments as in §6.3. No override. Ctrl+Win+L opens the lock menu. |
| 6 | GitHub prereq | Syncs agent memory and config (separate private repo). |
| 7 | Shopping price | Price before shipping and tax. |
| 8 | Xbox | For Game Pass games (Windows VM). |
| 9 | Personal clusters | New random groups each time; method in §9.3. |
| 10 | Home screen | Clock (bottom left), notification stack (bottom right), open-workspaces indicator (top left); open Workspaces glow in the dial. |
| 11 | Spotify | Has Premium. |
| 12 | AI on assignments | Per-assignment "AI allowed" flag, on by default; the owner turns it off where needed. |

## 13. Calls made

All calls in v0.1 were approved by the owner. New in v0.2, for review:
- Notification stack: at most 4 visible plus "+N", newest at the bottom, click opens the agent's Workspace, sits above the music overlay.
- Open-workspaces indicator: dim initials or icons, with the last-used one brighter, clickable.
- Locked-out Workspaces are dimmed on the dial. Admin can't end a lock. Locks survive restarts.
- The lock menu also opens from a top-bar toggle.
- Personal clustering algorithm (§9.3).
- Game Pass recency is tracked by the launcher.

New in v0.3, for review:
- Dial center zone: 40 px radius.
- Bubbles stay up for 8 s. The prototype surfaces one notable event every 15 s across all agents.

New in v0.4, for review:
- Dial stickiness: 24 px past a sector edge before the highlight moves.
- Pucks never fully stop: the table keeps them drifting at about 10 px/s (none with reduced motion). This replaces the v0.3 float.
- Puck feel: low air friction, slightly soft bounces, fling speed capped. Start spots are random on every open.
- Windowed browser: the owner saw dial misbehaviour outside full screen; not reproducible in Chromium, and the OS always runs full screen, so it is parked.

New in v0.5: the Phase 2 steps 1–2 calls are listed in [that design's §13](2026-12-10-phase2-base-and-panes-design.md#13-calls-made-for-the-owners-review).

## 14. Changelog

- **v0.6 (2026-12-13):** the owner's Phase 2 answers.
  - Locks apply to native apps.
  - The Work browser session persists like a normal browser.
  - Passwords are typed by the owner; MFA on their phone.
  - One monitor now, more later (new open question Q-B).
  - Voice and video calls in the VM, best effort.
- **v0.5 (2026-12-10):** Phase 2 decisions.
  - The owner will live in the Phase 2 VM day to day.
  - Phase 2 split into five steps; steps 1–2 (base, real browser panes) come first.
  - NixOS, KWin and VMware Workstation chosen; web panes are `WebContentsView`s.
  - One full-screen shell window; Workspaces are sets of views in it.
- **v0.4 (2026-12-09):** owner's prototype feedback, round 2.
  - Agents become air-hockey pucks: random spots, edge and puck collisions, drag and fling.
  - Sticky dial sectors so the highlight doesn't race ahead of the cursor.
  - Agent model named generically; the exact model ID belongs in config.
- **v0.3 (2026-12-09):** owner's prototype feedback.
  - Dial hover by invisible sectors from the screen center.
  - Larger, scattered, floating agent icons.
  - Bubbles only for notable events; routine work goes to the Admin logs.
  - Personal, music overlay and Admin to get a visual makeover after prototyping.
- **v0.2 (2026-12-09):**
  - The owner's answers to Q1–Q12.
  - Home screen elements, lock menu shortcut and no-override rule.
  - Game Pass via the VM; Personal clustering; per-assignment AI flag.
  - Private state repo; specifics made generic for the public repo.
  - New open question Q-A (usage on Pro).
- **v0.1 (2026-12-09):** first draft from the owner's requirements (iteration 1) and sketches 1–8, plus decisions from the planning conversation.
