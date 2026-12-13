# Workspace OS: Phase 1 web prototype

A browser mock-up of the Workspace OS desktop: the Home screen, the Workspace dial, the seven Workspaces, locks, music, and scripted agents. It exists to settle layout and feel before anything moves to a VM. Spec: [`../docs/superpowers/specs/2026-12-09-workspace-os-design.md`](../docs/superpowers/specs/2026-12-09-workspace-os-design.md).

## Run it

Needs Node 22 or newer.

```bash
npm install
```

```bash
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`).

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm test` | Unit and component tests (Vitest + jsdom) |
| `npm run typecheck` | TypeScript, no output |
| `npm run build` | Typecheck, then a production build in `dist/` |
| `npm run preview` | Serve `dist/` |
| `node scripts/smoke.mjs` | Real-browser run through every Workspace; screenshots go to `$SMOKE_OUT` (default `smoke-out/`). Run `npm run build` first. |
| `node scripts/smoke.mjs --hmr` | Edits `school.json` on a dev server and checks the UI updates live, then restores the file |

The smoke script uses the Playwright that's already on the machine. It isn't a package dependency.

## Run it inside the shell

Phase 2 wraps this UI in an Electron shell (`../shell`) with real web panes, real app launching and the global keys. On a Linux desktop with X11 or XWayland:

```bash
cd ../shell && npm install
```

```bash
npm run dev
```

| Command (in `shell/`) | What it does |
|---|---|
| `npm run dev` | Builds this UI and the shell, then opens the shell |
| `WOS_UI_URL=http://localhost:5173 npm run dev` | Loads the UI from a running `npm run dev` here instead, for hot reload |
| `npm test` | The shell's unit tests (Vitest) |
| `npm run e2e` | Builds everything, then drives the real shell under `xvfb-run` (Playwright) |
| `npm run typecheck` | TypeScript, no output |

In the shell, real names go in `~/.config/workspace-os/local.json` (or `$WOS_CONFIG_DIR/local.json`), same format as `src/config/local.json`. The shell watches it and applies changes live. The global keys come from the keys daemon, which the NixOS build runs as a system service. Without it the UI falls back to its own key handling (the Alt stand-in above), which only works while the shell window has focus.

## Keys

Browsers keep the Windows key for themselves, so **Alt stands in for Win**. Click **Full screen** on Home and the prototype also tries the Keyboard Lock API, which lets the real Win key through in Chromium.

| Keys | Where | Does |
|---|---|---|
| Hold Alt (200 ms) | Home | Opens the dial. Move toward a Workspace and let go to open it; let go in the middle, or press any other key, to cancel. |
| Tap Ctrl + Alt | Anywhere | Back to Home |
| Ctrl + Alt + L | A Workspace with a lock | Lock menu |
| Ctrl + Alt + scroll | Anywhere | Volume |
| Alt + S | Anywhere | Show or hide the music overlay |
| Alt + P | Anywhere | Play or pause |
| Alt + [ and Alt + ] | Anywhere | Previous and next track |
| Escape | Menus, lock menu | Close |

Mouse: click an agent to address it in the chat, or drag it to shove the others around and let go to fling it. Scroll on the album cover to change shuffle mode, middle-click it to open the library grid. Right-click an app in Personal to tag it to another Workspace. Right-click a Shopping tab to send it to the agent.

## Change the config live

Everything a Workspace shows comes from JSON in `src/config/`:

- `system.json`: the Super key stand-in, dial hold time, tooltip delay, lock presets, Workspace order and service names.
- `workspaces/<id>.json`: name, icon, lock type, sign-in prerequisites, pane layout and agents.

With `npm run dev` running, save a file and the UI updates in place. If a file doesn't validate, a toast names the bad field and the last good config stays in use, even across a reload.

## Keep real names out of the repo

This repo is public, so the committed config uses stand-in names. Put real ones in `src/config/local.json`. It's git-ignored and deep-merged over the committed files, and lists of things with an `id` (agents, for example) merge by id, so you only write what changes:

```json
{
  "system": {
    "serviceLabels": { "lms": "Your LMS name" }
  },
  "workspaces": {
    "school": {
      "name": "Your school",
      "agents": [{ "id": "calculus", "name": "MATH 201" }]
    }
  }
}
```

That renames the Calculus agent and leaves its icon, effort and scripted lines alone.

## What's mocked

Nothing here talks to a real service. Phase 2 swaps these for real ones.

- **Agents:** scripted bubbles for notable events only (routine work goes to the Admin logs), replies, notifications, popups, chatter, effort escalation, idea proposals, calendar finds and shopping finds, all on timers.
- **Sign-ins:** every service starts signed in. Sign out from the Admin terminal (`signout lms`) to see a Workspace's sign-in check.
- **Browsers, email, LMS and records:** placeholder panes and fixed inbox rows.
- **Shopping:** the `+` tab opens made-up product pages. Prices are before shipping and tax.
- **Admin:** usage numbers, the file tree and the terminal commands (`help` lists them).
- **Music:** a fixed library with no audio.
- **Apps:** launching shows a toast. Game Pass titles say they'd open in the Windows VM.
- **Locks:** real timers saved in local storage, but nothing outside this page is blocked.

State lives in the browser's local storage under `wos.*` keys. Clear them to start fresh.
