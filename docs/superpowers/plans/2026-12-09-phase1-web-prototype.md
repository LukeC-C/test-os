# Phase 1 Web Prototype Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A clickable browser prototype of Workspace OS. It has the home screen and dial, the seven Workspaces with their sketched dashboards, locks, the music overlay and mocked agents. Everything is config-driven and hot-reloadable.

**Architecture:**
- A Vite + React + TypeScript single-page app in `prototype/`.
- Zustand stores hold all state, persisted to localStorage under keys prefixed `wos.`.
- Pure modules carry the logic and are unit-tested: shortcut engine, lock rules, dial geometry, clustering, todo colors and so on. React components stay thin.
- Workspaces, layouts and agents come from JSON config that zod validates and Vite HMR hot-reloads. A git-ignored `local.json` overrides it.

**Tech Stack:** React 19, TypeScript, Vite, zustand, zod, react-resizable-panels, docx, @fontsource (Source Serif 4, JetBrains Mono), Vitest, jsdom, Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-09-workspace-os-design.md`. Phase 1 scope is §11; behavior is §6–§9. Read both.

## Global Constraints

**Repo and data**
- All code lives in `prototype/`. Commands run from `prototype/`. Node ≥ 20, npm.
- The repo is public. Committed files use generic names only. Real names belong in `prototype/src/config/local.json`, which is git-ignored (already in `.gitignore`).
- No network calls. Every service, agent, page and figure is mocked.
- Persisted state lives in localStorage under keys `wos.<slice>`.

**Values from the spec**
- Super key: a configurable stand-in, default `"Alt"`. `"Meta"` is always accepted too. Shortcut labels show the configured key ("Alt" or "Win").
- Dial hold: 200 ms. Dial dead zone: 24 px. Dial radius: 180 px.
- Tooltip delay: 1000 ms. Notification stack: at most 4 shown.
- Lock presets: 25 / 50 / 90 minutes, plus custom (1–600 minutes). Volume step: 5, range 0–100, default 50.
- Lock types: school, work, design → `"in"`; personal, shopping → `"out"`; calendar, admin → `null`. No early unlock. Admin is always reachable.
- Todo colors: due today or overdue → dark-red; due in 1–3 days → light-red; 4–7 days → yellow; more than 7 days → green.
- Idea statuses: completed → green; in-progress → yellow; stuck → orange; not-started → red.
- Agent bubbles are at most 8 words. Shopping prices are before shipping and tax.

**Style**
- Dark theme only, from CSS variables in `src/styles/tokens.css`. Corner radius is 4 px.
- Titles and subtitles use the serif font; body and data use the monospace font.
- No styling copied from the sketches.

## Review Focus

These failure modes are implied by the spec but not covered by any single feature test. Each line has a test in the named task.
1. **Reload during an active lock.** The lock still holds after a reload, and a lock that expired while the app was closed is gone. (Task 4)
2. **Window loses focus while Super is held** (alt-tab mid-chord). No dial and no Home jump appear afterwards; the held-key state resets. (Tasks 3, 5)
3. **Invalid config saved during hot reload.** The UI keeps the last good config and shows an error toast instead of going blank. (Task 2)
4. **A config edit changes a Workspace's layout tree.** Saved pane sizes from the old tree are not applied to the new panes. (Task 7)
5. **Notifications from a locked Workspace.** They're held back while it's locked and appear once the lock ends; they aren't lost. (Task 10)

---

## File structure

```
prototype/
  package.json  tsconfig.json  vite.config.ts  index.html  README.md
  scripts/smoke.mjs                      # Task 17: Playwright screenshots
  src/
    main.tsx  App.tsx
    styles/tokens.css  styles/base.css
    test/setup.ts
    config/   schema.ts merge.ts configStore.ts load.ts system.json workspaces/*.json  (local.json is git-ignored)
    input/    shortcutEngine.ts useShortcuts.ts pointer.ts labels.ts
    shell/    store.ts Shell.tsx VolumeHud.tsx
    home/     HomeScreen.tsx Clock.tsx OpenIndicator.tsx NotificationStack.tsx
    dial/     geometry.ts Dial.tsx
    locks/    locks.ts lockStore.ts LockMenu.tsx
    auth/     authStore.ts
    ui/       Tooltip.tsx BlurOverlay.tsx LoadingDots.tsx ContextMenu.tsx toastStore.ts Toasts.tsx
    workspace/ registry.ts WorkspaceView.tsx TopBar.tsx LayoutRenderer.tsx layoutSignature.ts PrereqGate.tsx WorkspacePopups.tsx
    agents/   agentStore.ts runtime.ts mentions.ts notifications.ts AgentBar.tsx ChatBox.tsx
    music/    musicStore.ts shuffle.ts honeycomb.ts MusicOverlay.tsx LibraryGrid.tsx
    panes/    BrowserPane TodoPane NotesPane EmailPane WorkTabsPane AppField IdeasPane CalendarPane ProductsPane WardrobePane AdminConsole (.tsx)
    tabs/     NoteEditorTab TerminalTab FilesTab (.tsx)
    school/   todo.ts todoStore.ts notesStore.ts export.ts
    personal/ rng.ts clusters.ts appTagStore.ts SideDrawer.tsx
    ideas/    ideas.ts ideasStore.ts
    calendar/ events.ts
    shopping/ extract.ts productsStore.ts wardrobeStore.ts thumbnail.ts
    admin/    terminal.ts UsageRing.tsx
    mock/     school.ts work.ts apps.ts library.ts events.ts productPages.ts usage.ts files.ts
```

Tests sit next to their module as `*.test.ts(x)`. To run one: `npx vitest run <path>`.

---

### Task 1: Scaffold the app, design tokens, test setup

**Files:**
- Create: `prototype/package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/styles/tokens.css`, `src/styles/base.css`, `src/test/setup.ts`
- Test: `src/App.test.tsx`

**Interfaces:**
- Produces: `App` (default export, renders `<div data-testid="shell">`). npm scripts `dev`, `build` (`tsc --noEmit && vite build`), `preview`, `test` (`vitest run`), `typecheck` (`tsc --noEmit`). The CSS variables listed below.

- [ ] **Step 1: Create the package and install dependencies**
  - Install runtime deps: `npm i react react-dom zustand zod react-resizable-panels docx @fontsource/source-serif-4 @fontsource/jetbrains-mono`
  - Install dev deps: `npm i -D vite @vitejs/plugin-react typescript vitest jsdom @testing-library/react @testing-library/user-event @testing-library/jest-dom @types/react @types/react-dom`
  - `tsconfig.json`: strict, `jsx: react-jsx`, `moduleResolution: bundler`, `resolveJsonModule`, `types: ["vitest/globals"]`.
  - `vite.config.ts`: the React plugin, plus `test: { environment: 'jsdom', globals: true, setupFiles: 'src/test/setup.ts' }`.
  - `src/test/setup.ts`:
    - import `@testing-library/jest-dom/vitest`
    - stub `ResizeObserver` (observe/unobserve/disconnect as no-ops)
    - `beforeEach(() => localStorage.clear())`

- [ ] **Step 2: Write the failing test**

```tsx
it('renders the shell root', () => {
  render(<App />);
  expect(screen.getByTestId('shell')).toBeInTheDocument();
});
```

- [ ] **Step 3: Run it and see it fail.** Run `npx vitest run src/App.test.tsx`. Expected: FAIL (App not found).

- [ ] **Step 4: Implement `App`, `main.tsx` and the styles**
  - `main.tsx` imports the fonts, `tokens.css` and `base.css`, then mounts `App`.
  - `tokens.css` defines these on `:root`:

| Group | Variables |
|---|---|
| Surfaces | `--bg #0b0c0e`, `--surface #131519`, `--surface-2 #1a1d22`, `--border #2a2e35` |
| Text | `--text #e6e6e3`, `--muted #8a8f98`, `--accent #d4b26a` |
| Status | `--status-dark-red #8b1a1a`, `--status-light-red #e5484d`, `--status-yellow #f5c542`, `--status-green #3fb950`, `--status-orange #f08c2e` |
| Shape | `--radius 4px`, `--space-1..6` = 4/8/12/16/24/32 px |
| Fonts | `--font-serif 'Source Serif 4', Georgia, serif`, `--font-mono 'JetBrains Mono', ui-monospace, monospace` |

  - `base.css`:
    - full-viewport dark body
    - `h1..h3` use `--font-serif`; everything else uses `--font-mono`
    - `button` reset using `--radius`

- [ ] **Step 5: Run the tests and the build.** `npx vitest run` and `npm run build` must both pass.

- [ ] **Step 6: Commit.** `git add prototype && git commit -m "feat(prototype): scaffold Vite React app with tokens and test setup"`

---

### Task 2: Config schema, defaults, local overrides, hot reload

**Files:**
- Create:
  - `src/config/schema.ts`, `merge.ts`, `configStore.ts`, `load.ts`
  - `src/config/system.json`
  - `src/config/workspaces/{school,work,personal,design,shopping,calendar,admin}.json`
- Test: `src/config/schema.test.ts`, `src/config/merge.test.ts`, `src/config/configStore.test.ts`

**Interfaces:**
- Produces, all from `schema.ts` and inferred from zod:
  - `WorkspaceId = 'school'|'work'|'personal'|'design'|'shopping'|'calendar'|'admin'`
  - `PaneKind = 'agents'|'chat'|'todo'|'notes'|'browser'|'email'|'workTabs'|'ideas'|'products'|'wardrobe'|'calendar'|'appField'|'adminConsole'`
  - `LayoutNode = { type:'pane'; id:string; pane:PaneKind; label?:string } | { type:'split'; id:string; dir:'row'|'column'; sizes:number[]; children:LayoutNode[] }`. `label` names a browser pane's first tab (e.g. "GitHub").
  - `Effort = 'low'|'medium'|'high'`
  - `AgentConfig { id; name; icon; effort: Effort; escalateOn?: string; escalatesTo?: Effort; memory: boolean; mock: { bubbles: string[]; replies: string[]; notifications?: string[]; popups?: string[]; ideaProposals?: string[] } }`
  - `WorkspaceConfig { id: WorkspaceId; name; icon; lockType: 'in'|'out'|null; prereqs: string[]; allowNewTabs: boolean; drawer: boolean; layout: LayoutNode; agents: AgentConfig[] }`
  - `SystemConfig { superKey: 'Alt'|'Meta'; dialHoldMs; tooltipDelayMs; notificationMax; lockPresetsMin: number[]; volumeStep; workspaceOrder: WorkspaceId[]; serviceLabels: Record<string,string> }`
  - `AppConfig { system: SystemConfig; workspaces: Record<WorkspaceId, WorkspaceConfig> }`
  - `RawConfig { system: unknown; workspaces: unknown[] }`
- Produces, functions:
  - `parseConfig(raw: RawConfig): { ok: true; config: AppConfig } | { ok: false; error: string }`
  - `deepMerge<T>(base: T, over: unknown): T`: plain objects merge recursively; arrays and primitives are replaced.
  - `applyLocalOverrides(raw: RawConfig, local: unknown): RawConfig`. `local` is shaped `{ system?, workspaces?: Record<id, partial> }`.
  - `useConfigStore` with state `{ config: AppConfig; error: string | null; applyRaw(raw: RawConfig): void }`
  - `useConfig(): AppConfig`, `useWorkspace(id: WorkspaceId): WorkspaceConfig`
  - `load.ts` builds the raw config from `import.meta.glob('./workspaces/*.json', { eager: true })` plus `import.meta.glob('./local.json', { eager: true })` (empty when the file is absent), calls `applyRaw`, and calls `import.meta.hot?.accept()` so edits re-run it.

**Default config content:**
- `system.json`:

```json
{ "superKey": "Alt", "dialHoldMs": 200, "tooltipDelayMs": 1000, "notificationMax": 4,
  "lockPresetsMin": [25, 50, 90], "volumeStep": 5,
  "workspaceOrder": ["school","work","personal","design","shopping","calendar","admin"],
  "serviceLabels": { "claude": "Claude", "github": "GitHub", "lms": "University LMS",
    "records-portal": "Student records portal", "uni-email": "University email",
    "work-email": "Work email", "discord": "Discord", "steam": "Steam", "google": "Google", "xbox": "Xbox" } }
```

- Workspace layouts (pane id = pane kind unless shown):

| Workspace | lockType | prereqs | layout |
|---|---|---|---|
| school | in | claude, github, lms, records-portal, uni-email | `row[ column[agents 35, row[chat 50, browser 50] 65] 80, column[todo 60, notes 40] 20 ]` |
| work | in | claude, github, work-email | `row[ column[agents 35, chat 65] 55, column[workTabs 60, email 40] 45 ]` |
| personal | out | discord, steam, google, xbox | `appField` (single pane), `drawer: true` |
| design | in | claude, github | `row[ column[agents 35, chat 65] 60, column[ideas 65, browser 35] 40 ]`, browser `label: "GitHub"` |
| shopping | out | claude, github | `row[ column[agents 30, chat 70] 55, column[products 60, wardrobe 40] 45 ]`, `allowNewTabs: true` |
| calendar | null | claude, github, google | `row[ column[agents 30, chat 70] 55, column[calendar 60, browser 40] 45 ]` |
| admin | null | claude, github | `adminConsole` (single pane) |

- Agents (generic names; give each 3–4 mock bubbles of ≤ 8 words and 2–3 replies):

| Workspace | Agents (id: effort) |
|---|---|
| school | `calculus`, `physics`, `programming`, `writing`, `statistics`: medium, with `escalateOn: "assignment"`, `escalatesTo: "high"`. `records`: medium. `email`: medium, with `popups`. Give 2 class agents `notifications`. |
| work | `org`: medium, `projects`: high. Both `memory: false`. |
| design | `coder`, `designer`, `debugger`: high. `designer` has `ideaProposals`. |
| shopping | `stylist`: medium, with `escalateOn: "find"`, `escalatesTo: "high"`, and `notifications`. |
| calendar | `planner`: low, with `notifications`. |
| admin | `admin`: high. |

- [ ] **Step 1: Write the failing tests**

```ts
// schema.test.ts (loads the default JSON files directly)
it('accepts the default config', () => {
  const r = parseConfig(defaultRaw());
  expect(r.ok).toBe(true);
  if (r.ok) {
    expect(Object.keys(r.config.workspaces)).toHaveLength(7);
    expect(r.config.workspaces.school.lockType).toBe('in');
    expect(r.config.workspaces.personal.lockType).toBe('out');
    expect(r.config.workspaces.calendar.lockType).toBeNull();
  }
});
it('rejects a bubble over 8 words', () => {
  const raw = defaultRaw(); (raw.workspaces[0] as any).agents[0].mock.bubbles = ['one two three four five six seven eight nine'];
  const r = parseConfig(raw); expect(r.ok).toBe(false); if (!r.ok) expect(r.error).toMatch(/bubble/i);
});
it('rejects a split whose sizes do not match its children', () => { /* sizes [50] with 2 children → ok:false */ });
it('rejects duplicate pane ids within a workspace', () => { /* two panes id "chat" → ok:false */ });

// merge.test.ts
it('overrides names locally and keeps everything else', () => {
  const out = applyLocalOverrides(defaultRaw(), { workspaces: { school: { name: 'Uni' } }, system: { serviceLabels: { lms: 'MyLMS' } } });
  const r = parseConfig(out); expect(r.ok && r.config.workspaces.school.name).toBe('Uni');
  expect(r.ok && r.config.system.serviceLabels.lms).toBe('MyLMS');
  expect(r.ok && r.config.system.serviceLabels.github).toBe('GitHub');
});
it('replaces arrays instead of merging them', () => { expect(deepMerge({ a: [1, 2] }, { a: [3] })).toEqual({ a: [3] }); });

// configStore.test.ts (Review Focus 3)
it('keeps the last good config when a bad one arrives', () => {
  const before = useConfigStore.getState().config;
  useConfigStore.getState().applyRaw({ system: {}, workspaces: [] });
  expect(useConfigStore.getState().config).toBe(before);
  expect(useConfigStore.getState().error).toMatch(/.+/);
});
```

- [ ] **Step 2: Run them and see them fail.** `npx vitest run src/config`

- [ ] **Step 3: Implement the schemas, merge, store and loader, and write the JSON files.**
  - zod `superRefine` handles the bubble word count, sizes length, sizes summing to 100 ± 0.5, and unique pane ids.
  - Error strings name the path, e.g. `workspaces.school.agents.calculus.mock.bubbles[0]`.
  - The initial store config is the parsed defaults. Throw at startup if the defaults are invalid.

- [ ] **Step 4: Run the tests and see them pass.** `npx vitest run src/config`

- [ ] **Step 5: Commit.** `git commit -am "feat(prototype): config schema, defaults, local overrides, hot reload"` (add the new files first).

---

### Task 3: Shortcut engine (pure)

**Files:**
- Create: `src/input/shortcutEngine.ts`, `src/input/labels.ts`
- Test: `src/input/shortcutEngine.test.ts`, `src/input/labels.test.ts`

**Interfaces:**
- Produces:
  - `type Token = 'Control' | 'Super' | string`. Other keys use `KeyboardEvent.code`: `KeyL`, `KeyS`, `KeyP`, `BracketLeft`, `BracketRight`.
  - `type ShortcutAction = {type:'goHome'}|{type:'dialOpen'}|{type:'dialRelease'}|{type:'dialCancel'}|{type:'lockMenu'}|{type:'toggleMusic'}|{type:'playPause'}|{type:'prevTrack'}|{type:'nextTrack'}|{type:'volume'; delta:number}`
  - `createShortcutEngine(opts: { dialHoldMs: number; volumeStep: number; isHome: () => boolean }): ShortcutEngine`
  - `ShortcutEngine { keyDown(t: Token, now: number): ShortcutAction[]; keyUp(t, now); wheel(deltaY: number, now: number); tick(now: number); reset(): void; superDown(): boolean }`
  - `formatShortcut(parts: string[], superKey: 'Alt'|'Meta'): string`. `'Super'` renders as `Alt` or `Win`, and parts are joined with `+`.

**Rules:**
- **Ctrl+Super tap → `goHome`.** Fires on the first release of Ctrl or Super, but only if no other key or wheel event happened since both were down.
- **Ctrl+Super+wheel → `volume`.** `deltaY < 0` gives `+volumeStep`; otherwise `-volumeStep`. This marks the chord dirty.
- **Ctrl+Super+`KeyL` → `lockMenu`.** Also marks the chord dirty.
- **Super held alone ≥ `dialHoldMs` with `isHome()` → `dialOpen`.** Emitted once, from `tick`.
  - While the dial is open, any other key → `dialCancel`, and the later Super release emits nothing.
  - Otherwise, Super release → `dialRelease`.
- **Super+`KeyS` / `KeyP` / `BracketLeft` / `BracketRight`** (Ctrl not held) → `toggleMusic` / `playPause` / `prevTrack` / `nextTrack`. Each one suppresses the pending dial.
- **`reset()`** clears all held state.

- [ ] **Step 1: Write the failing tests** (`isHome` is a mutable `let home = true`):

```ts
const mk = () => createShortcutEngine({ dialHoldMs: 200, volumeStep: 5, isHome: () => home });
it('Ctrl+Super tap goes home', () => { const e = mk(); e.keyDown('Control',0); e.keyDown('Super',10); expect(e.keyUp('Super',100)).toEqual([{type:'goHome'}]); expect(e.keyUp('Control',120)).toEqual([]); });
it('Super first then Ctrl also goes home', () => { const e = mk(); e.keyDown('Super',0); e.keyDown('Control',10); expect(e.keyUp('Control',50)).toEqual([{type:'goHome'}]); });
it('wheel during Ctrl+Super changes volume and cancels home', () => { const e = mk(); e.keyDown('Control',0); e.keyDown('Super',0);
  expect(e.wheel(-100,10)).toEqual([{type:'volume',delta:5}]); expect(e.wheel(100,20)).toEqual([{type:'volume',delta:-5}]);
  expect(e.keyUp('Super',30)).toEqual([]); });
it('wheel without both modifiers does nothing', () => { const e = mk(); e.keyDown('Super',0); expect(e.wheel(-1,1)).toEqual([]); });
it('Ctrl+Super+L opens the lock menu only', () => { const e = mk(); e.keyDown('Control',0); e.keyDown('Super',0); expect(e.keyDown('KeyL',5)).toEqual([{type:'lockMenu'}]); expect(e.keyUp('Super',9)).toEqual([]); });
it('holding Super on Home opens the dial once after 200ms', () => { const e = mk(); e.keyDown('Super',0);
  expect(e.tick(150)).toEqual([]); expect(e.tick(200)).toEqual([{type:'dialOpen'}]); expect(e.tick(300)).toEqual([]);
  expect(e.keyUp('Super',400)).toEqual([{type:'dialRelease'}]); });
it('no dial away from Home', () => { home = false; const e = mk(); e.keyDown('Super',0); expect(e.tick(500)).toEqual([]); home = true; });
it('no dial while Ctrl is held', () => { const e = mk(); e.keyDown('Control',0); e.keyDown('Super',0); expect(e.tick(500)).toEqual([]); });
it('another key cancels an open dial', () => { const e = mk(); e.keyDown('Super',0); e.tick(250);
  expect(e.keyDown('KeyA',260)).toEqual([{type:'dialCancel'}]); expect(e.keyUp('Super',300)).toEqual([]); });
it('Super+S toggles music and suppresses the dial', () => { const e = mk(); e.keyDown('Super',0);
  expect(e.keyDown('KeyS',50)).toEqual([{type:'toggleMusic'}]); expect(e.tick(400)).toEqual([]); });
it.each([['KeyP','playPause'],['BracketLeft','prevTrack'],['BracketRight','nextTrack']])('Super+%s → %s', (code, type) => {
  const e = mk(); e.keyDown('Super',0); expect(e.keyDown(code,10)).toEqual([{ type }]); });
it('reset clears a held Super (Review Focus 2)', () => { const e = mk(); e.keyDown('Super',0); e.reset(); expect(e.tick(500)).toEqual([]); expect(e.keyUp('Super',600)).toEqual([]); });
// labels.test.ts
it('formats with the configured super key', () => { expect(formatShortcut(['Ctrl','Super','L'],'Alt')).toBe('Ctrl+Alt+L'); expect(formatShortcut(['Ctrl','Super','L'],'Meta')).toBe('Ctrl+Win+L'); });
```

- [ ] **Step 2: Run them and see them fail.** `npx vitest run src/input`
- [ ] **Step 3: Implement the engine** as a small state machine: a held-token set, `chordClean`, `superSince`, `dialState: 'idle'|'open'|'cancelled'|'suppressed'`. Implement `formatShortcut`.
- [ ] **Step 4: Run the tests and see them pass.**
- [ ] **Step 5: Commit.** `git commit -m "feat(prototype): pure shortcut engine and labels"`

---

### Task 4: Lock rules and lock store

**Files:**
- Create: `src/locks/locks.ts`, `src/locks/lockStore.ts`
- Test: `src/locks/locks.test.ts`, `src/locks/lockStore.test.ts`

**Interfaces:**
- Consumes: `WorkspaceId` (Task 2).
- Produces:
  - `interface Lock { workspaceId: WorkspaceId; type: 'in'|'out'; endsAt: number }`
  - `activeLocks(locks: Lock[], now: number): Lock[]`
  - `isAccessible(ws: WorkspaceId, locks: Lock[], now: number): boolean`
    - `admin` is always accessible.
    - An active `out` lock on `ws` makes it inaccessible.
    - An active `in` lock on X makes every Workspace except X and admin inaccessible.
  - `canStartLock(ws, lockType: 'in'|'out'|null, locks, now): boolean`. True when `lockType` isn't null, `ws` has no active lock, and `ws` is accessible.
  - `startLock(locks, ws, type, minutes, now): Lock[]`. Throws unless `minutes` is an integer from 1 to 600.
  - `remainingMs(lock, now): number`, floored at 0.
  - `formatRemaining(ms): string`. Gives `m:ss` under an hour and `h:mm:ss` from an hour up.
  - `useLockStore`, persisted as `wos.locks`, with state `{ locks: Lock[]; start(ws, type, minutes, now?): void; prune(now?): void }`. Calls `prune(Date.now())` on rehydrate.

- [ ] **Step 1: Write the failing tests**

```ts
const T = 1_000_000;
it('lock-in blocks other workspaces but never admin', () => { const l = startLock([], 'school', 'in', 25, T);
  expect(isAccessible('school', l, T)).toBe(true); expect(isAccessible('work', l, T)).toBe(false); expect(isAccessible('admin', l, T)).toBe(true); });
it('lock-out blocks only that workspace', () => { const l = startLock([], 'personal', 'out', 25, T);
  expect(isAccessible('personal', l, T)).toBe(false); expect(isAccessible('shopping', l, T)).toBe(true); });
it('expired locks stop applying', () => { const l = startLock([], 'personal', 'out', 25, T);
  expect(isAccessible('personal', l, T + 25*60_000)).toBe(true); expect(activeLocks(l, T + 25*60_000)).toEqual([]); });
it('cannot start a lock on a workspace without a lock type, already locked, or blocked', () => {
  expect(canStartLock('calendar', null, [], T)).toBe(false);
  const l = startLock([], 'school', 'in', 25, T);
  expect(canStartLock('school', 'in', l, T)).toBe(false); expect(canStartLock('personal', 'out', l, T)).toBe(false); });
it('rejects bad durations', () => { expect(() => startLock([], 'school', 'in', 0, T)).toThrow(); expect(() => startLock([], 'school', 'in', 601, T)).toThrow(); });
it('formats remaining time', () => { expect(formatRemaining(24*60_000+59_000)).toBe('24:59'); expect(formatRemaining(65*60_000)).toBe('1:05:00'); });
// lockStore.test.ts (Review Focus 1)
it('survives a reload and drops locks that expired meanwhile', async () => {
  vi.useFakeTimers(); vi.setSystemTime(T);
  useLockStore.getState().start('school', 'in', 25); useLockStore.getState().start('personal', 'out', 1);
  vi.setSystemTime(T + 2*60_000);
  useLockStore.setState({ locks: [] }, false); await useLockStore.persist.rehydrate();
  expect(useLockStore.getState().locks.map(l => l.workspaceId)).toEqual(['school']);
  vi.useRealTimers();
});
```

- [ ] **Step 2: Run them and see them fail.** `npx vitest run src/locks`
- [ ] **Step 3: Implement `locks.ts` and `lockStore.ts`** (zustand `persist`, `onRehydrateStorage` → prune).
- [ ] **Step 4: Run the tests and see them pass.**
- [ ] **Step 5: Commit.** `git commit -m "feat(prototype): lock rules and persisted lock store"`

---

### Task 5: Shell store, Home screen, shortcut wiring, volume HUD, toasts

**Files:**
- Create:
  - `src/shell/store.ts`, `src/shell/Shell.tsx`, `src/shell/VolumeHud.tsx`
  - `src/home/HomeScreen.tsx`, `src/home/Clock.tsx`, `src/home/OpenIndicator.tsx`
  - `src/input/useShortcuts.ts`, `src/input/pointer.ts`
  - `src/ui/toastStore.ts`, `src/ui/Toasts.tsx`
- Modify: `src/App.tsx` (render `<Shell/>` inside the `data-testid="shell"` root, and import `config/load`).
- Test: `src/shell/store.test.ts`, `src/home/HomeScreen.test.tsx`, `src/input/useShortcuts.test.tsx`

**Interfaces:**
- Consumes: `useConfig` (Task 2), `createShortcutEngine` (Task 3), `isAccessible` and `useLockStore` (Task 4).
- Produces:
  - `type View = { kind:'home' } | { kind:'workspace'; id: WorkspaceId }`
  - `type TabKind = 'noteEditor'|'terminal'|'files'|'browser'`
  - `interface Tab { id: string; kind: TabKind; title: string; params?: Record<string,string> }`
  - `useShellStore`, persisted as `wos.shell`, saving only `open`, `lastUsed`, `tabs`, `activeTab`, `volume`, `prereqPassed`:
    - state: `{ view; open: WorkspaceId[]; lastUsed: WorkspaceId|null; tabs: Partial<Record<WorkspaceId, Tab[]>>; activeTab: Partial<Record<WorkspaceId, string>>; volume: number; musicVisible: boolean; dialOpen: boolean; dialHover: number|'center'; lockMenuOpen: boolean; prereqPassed: WorkspaceId[] }`
    - `goHome()`
    - `openWorkspace(id): boolean`: false when inaccessible; otherwise adds `id` to `open`, sets `view` and `lastUsed`.
    - `closeWorkspace(id)`: also drops `prereqPassed` for it; goes Home if `id` is the current view.
    - `openTab(ws, tab: Omit<Tab,'id'>): string`: activates the new tab.
    - `closeTab(ws, tabId)`: activates `'home'`.
    - `setActiveTab(ws, tabId)` (`'home'` = Home tab)
    - `setVolume(v)` (clamped 0–100), `toggleMusic()`, `setDialOpen(b)`, `setDialHover(h)`, `setLockMenuOpen(b)`, `markPrereqPassed(ws)`
  - `useShortcuts()`: mounted once in `Shell`. Responsibilities:
    - **Key mapping:** `key` in `['Meta', system.superKey]` → `'Super'`; `'Control'` → `'Control'`; anything else → `event.code`.
    - **Event handling:** window keydown/keyup (capture) and wheel (`{passive:false}`). Calls `preventDefault` while `engine.superDown()`. A 50 ms interval calls `tick`. Window `blur` calls `engine.reset()`.
    - **Real Win key:** on `fullscreenchange` into full-screen, call `navigator.keyboard?.lock?.()` (Keyboard Lock only works after `requestFullscreen`). `Meta` always maps to Super, so the real key works whenever the lock holds.
    - **Actions:**
      - `goHome` → `goHome()`; `volume` → `setVolume(volume + delta)`; `toggleMusic` → `toggleMusic()`
      - `dialOpen` → `setDialOpen(true)`; `dialCancel` → `setDialOpen(false)`
      - `dialRelease`: open `workspaceOrder[dialHover]` when `dialHover` is a number, then `setDialOpen(false)`
      - `lockMenu` → `setLockMenuOpen(true)`, only when the current view is a Workspace whose `lockType` isn't null
      - music actions are left for Task 11
  - `pointer.ts`: `lastPointer: {x,y}` and `trackPointer(): () => void` (window mousemove).
  - `useToastStore { toasts: {id,text}[]; push(text): void; dismiss(id) }`. `Toasts` auto-dismisses after 4 s. `Shell` pushes a toast when `useConfigStore.error` changes to non-null.
  - `HomeScreen`:
    - `Clock` (bottom-left; time via `toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})` plus a short date)
    - `OpenIndicator` (top-left; one button per open Workspace with its icon, `data-active` on `lastUsed`, `aria-label` = Workspace name, click → `openWorkspace`)
    - a faint "Full screen" button (top-right) that calls `document.documentElement.requestFullscreen()`
    - the bottom-right slot for `NotificationStack`, filled in Task 10
  - `VolumeHud` shows `Volume {n}` for 1.2 s after a volume change.
  - `Shell` calls `trackPointer()` in an effect and renders `HomeScreen` or a `WorkspaceView` placeholder `<main data-testid="workspace-{id}">` (Task 7 replaces it), plus `VolumeHud` and `Toasts`.

- [ ] **Step 1: Write the failing tests**

```ts
// store.test.ts
it('opens, remembers, and goes home', () => { const s = useShellStore.getState();
  expect(s.openWorkspace('school')).toBe(true); expect(useShellStore.getState().view).toEqual({ kind:'workspace', id:'school' });
  expect(useShellStore.getState().lastUsed).toBe('school'); s.goHome(); expect(useShellStore.getState().view.kind).toBe('home'); });
it('refuses an inaccessible workspace', () => { useLockStore.getState().start('personal','out',25);
  expect(useShellStore.getState().openWorkspace('personal')).toBe(false); });
it('clamps volume', () => { useShellStore.getState().setVolume(130); expect(useShellStore.getState().volume).toBe(100); });
it('tabs open active and close back to home', () => { const id = useShellStore.getState().openTab('shopping', { kind:'browser', title:'New tab' });
  expect(useShellStore.getState().activeTab.shopping).toBe(id); useShellStore.getState().closeTab('shopping', id);
  expect(useShellStore.getState().activeTab.shopping).toBe('home'); });
```
```tsx
// HomeScreen.test.tsx
it('shows the clock and one indicator mark per open workspace', () => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026,11,9,14,5));
  useShellStore.getState().openWorkspace('school'); useShellStore.getState().openWorkspace('work'); useShellStore.getState().goHome();
  render(<App />); expect(screen.getByText(/\d{1,2}:05/)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Work' })).toHaveAttribute('data-active', 'true'); vi.useRealTimers(); });
// useShortcuts.test.tsx
it('Ctrl+Alt tap returns home from a workspace', () => { useShellStore.getState().openWorkspace('school'); render(<App />);
  fireEvent.keyDown(window, { key:'Control', code:'ControlLeft' }); fireEvent.keyDown(window, { key:'Alt', code:'AltLeft' });
  fireEvent.keyUp(window, { key:'Alt', code:'AltLeft' }); expect(useShellStore.getState().view.kind).toBe('home'); });
it('Ctrl+Alt+wheel raises volume and shows the HUD', () => { render(<App />);
  fireEvent.keyDown(window, { key:'Control' }); fireEvent.keyDown(window, { key:'Alt' }); fireEvent.wheel(window, { deltaY: -100 });
  expect(useShellStore.getState().volume).toBe(55); expect(screen.getByText('Volume 55')).toBeInTheDocument(); });
it('window blur mid-chord resets keys (Review Focus 2)', () => { useShellStore.getState().openWorkspace('school'); render(<App />);
  fireEvent.keyDown(window, { key:'Control' }); fireEvent.keyDown(window, { key:'Alt' }); fireEvent.blur(window);
  fireEvent.keyUp(window, { key:'Alt' }); expect(useShellStore.getState().view.kind).toBe('workspace'); });
```

- [ ] **Step 2: Run them and see them fail.** `npx vitest run src/shell src/home src/input`
- [ ] **Step 3: Implement** the store, hook, pointer, toasts, Home, HUD and Shell as specified.
- [ ] **Step 4: Run the whole suite and see it pass.** `npx vitest run`
- [ ] **Step 5: Commit.** `git commit -m "feat(prototype): shell store, home screen, shortcut wiring, volume HUD, toasts"`

---

### Task 6: Dial menu

**Files:**
- Create: `src/dial/geometry.ts`, `src/dial/Dial.tsx`
- Modify: `src/shell/Shell.tsx` (render `<Dial/>` when `view.kind==='home' && dialOpen`)
- Test: `src/dial/geometry.test.ts`, `src/dial/Dial.test.tsx`

**Interfaces:**
- Consumes: `useShellStore` (`dialOpen`, `dialHover`, `setDialHover`, `open`), `isAccessible`, `lastPointer`, `useConfig().system.workspaceOrder`.
- Produces:
  - `orbitPositions(n: number, radius: number): {x:number; y:number}[]`: index 0 at the top, going clockwise.
  - `pickTarget(dx: number, dy: number, n: number, deadzone: number): number | 'center'`
  - `Dial`, centered on screen, with radius 180 and dead zone 24:
    - On mount, it records `lastPointer` as the origin. Window mousemove calls `setDialHover(pickTarget(x−ox, y−oy, n, 24))`. Hovering an inaccessible orb maps to `'center'`.
    - Each orb is a `div` with `data-ws`, `data-size` (`small` for the center, `medium` for orbit, `large` for hovered), `data-open="true"` (glow) for open Workspaces, and `data-disabled="true"` for inaccessible ones.

- [ ] **Step 1: Write the failing tests**

```ts
it('places orb 0 on top, clockwise', () => { const p = orbitPositions(4, 100);
  expect(p[0].x).toBeCloseTo(0); expect(p[0].y).toBeCloseTo(-100); expect(p[1].x).toBeCloseTo(100); expect(p[1].y).toBeCloseTo(0); });
it('picks by direction with a center dead zone', () => {
  expect(pickTarget(0,-50,4,24)).toBe(0); expect(pickTarget(50,0,4,24)).toBe(1); expect(pickTarget(5,5,4,24)).toBe('center'); });
```
```tsx
const holdAlt = () => { fireEvent.keyDown(window, { key:'Alt' }); act(() => { vi.advanceTimersByTime(250); }); };
it('hold, flick toward orb 1, release → opens work', () => { vi.useFakeTimers(); render(<App />); holdAlt();
  fireEvent.mouseMove(window, { clientX: lastPointer.x + 80, clientY: lastPointer.y - 40 }); // 63° from top: orb 1's sector is 26°–77°
  expect(document.querySelector('[data-ws="work"]')).toHaveAttribute('data-size', 'large');
  fireEvent.keyUp(window, { key:'Alt' }); expect(useShellStore.getState().view).toEqual({ kind:'workspace', id:'work' }); vi.useRealTimers(); });
it('release on center stays home', () => { vi.useFakeTimers(); render(<App />); holdAlt(); fireEvent.keyUp(window, { key:'Alt' });
  expect(useShellStore.getState().view.kind).toBe('home'); vi.useRealTimers(); });
it('glows open workspaces and disables locked ones', () => { vi.useFakeTimers(); useShellStore.getState().openWorkspace('school'); useShellStore.getState().goHome();
  useLockStore.getState().start('personal','out',25); render(<App />); holdAlt();
  expect(document.querySelector('[data-ws="school"]')).toHaveAttribute('data-open','true');
  expect(document.querySelector('[data-ws="personal"]')).toHaveAttribute('data-disabled','true'); vi.useRealTimers(); });
```

- [ ] **Step 2: Run them and see them fail.** `npx vitest run src/dial`
- [ ] **Step 3: Implement** the geometry and `Dial`. Orb sizes come from tokens (center 28 px, orbit 56 px, hovered 84 px), and the glow is an `--accent` box-shadow.
- [ ] **Step 4: Run the tests and see them pass.**
- [ ] **Step 5: Commit.** `git commit -m "feat(prototype): dial menu with direction picking, glow and lock dimming"`

---

### Task 7: Workspace frame (top bar, tabs, resizable layout, pane registry, tooltips)

**Files:**
- Create:
  - `src/workspace/registry.ts`, `WorkspaceView.tsx`, `TopBar.tsx`, `LayoutRenderer.tsx`, `layoutSignature.ts`
  - `src/ui/Tooltip.tsx`
- Modify: `src/shell/Shell.tsx` (render `<WorkspaceView id=…/>` for workspace views)
- Test: `src/workspace/layoutSignature.test.ts`, `src/workspace/WorkspaceView.test.tsx`, `src/ui/Tooltip.test.tsx`

**Interfaces:**
- Consumes: `LayoutNode`, `PaneKind`, `useWorkspace` (Task 2); the `Tab` and tab actions (Task 5); `formatShortcut` (Task 3).
- Produces:
  - `interface PaneProps { workspaceId: WorkspaceId; paneId: string }`
  - `interface TabProps { workspaceId: WorkspaceId; tab: Tab }`
  - `paneRegistry: Partial<Record<PaneKind, ComponentType<PaneProps>>>` and `tabRegistry: Partial<Record<TabKind, ComponentType<TabProps>>>` in `registry.ts`. Later tasks add entries here. Missing entries render a placeholder card labelled with the kind.
  - `layoutSignature(node: LayoutNode): string`: depends on structure, ids, directions and kinds; not on sizes. Example: `row:root(column:left(agents,chat),todo)`.
  - `LayoutRenderer({ workspaceId, layout })`:
    - Nested resizable groups from react-resizable-panels. Each split is a group with `direction` = `horizontal` for row and `vertical` for column, a drag handle between children, and default sizes from `sizes`. Each pane is wrapped in `<section data-pane-kind={pane} data-pane-id={id}>`.
    - Sizes are persisted under `wos.layout.{workspaceId}.{layoutSignature(layout)}`, using the library's auto-save or storage option.
  - `TopBar({ workspaceId })`, left to right. Every tab is `role="tab"` named by its title, with `aria-selected` on the active one:
    - the Home tab (house glyph, named "Home", can't be closed)
    - each open tab (title, plus a close × button with `aria-label="Close {title}"`)
    - `+` (`aria-label="New tab"`) when `allowNewTabs`; opens `{kind:'browser', title:'New tab'}`
    - for `admin`, a ★ button (`aria-label="Logs and terminal"`) that opens or activates the single `terminal` tab
    - at the right: a "Reset layout" button (clears the saved sizes and remounts), and, when `lockType`, a lock button (`aria-label="Lock menu"`) that calls `setLockMenuOpen(true)`, wrapped in `Tooltip` with `formatShortcut(['Ctrl','Super','L'], superKey)`
  - `Tooltip({ text, children })`: shows `role="tooltip"` after `tooltipDelayMs` of hover, and hides on leave.
  - `WorkspaceView({ id })`: `<main data-testid="workspace-{id}">` with the TopBar, then the active tab's content: `'home'` → `LayoutRenderer`; otherwise `tabRegistry[tab.kind]`.

- [ ] **Step 1: Write the failing tests**

```ts
// layoutSignature.test.ts (Review Focus 4)
const a: LayoutNode = { type:'split', id:'root', dir:'row', sizes:[60,40], children:[{type:'pane',id:'chat',pane:'chat'},{type:'pane',id:'todo',pane:'todo'}] };
it('ignores sizes', () => { expect(layoutSignature({ ...a, sizes:[30,70] })).toBe(layoutSignature(a)); });
it('changes when the tree changes', () => { const b = { ...a, children:[a.children[0], {type:'pane',id:'notes',pane:'notes'}] } as LayoutNode;
  expect(layoutSignature(b)).not.toBe(layoutSignature(a)); expect(layoutSignature({ ...a, dir:'column' })).not.toBe(layoutSignature(a)); });
```
```tsx
it('renders the school dashboard panes', () => { useShellStore.getState().openWorkspace('school'); render(<App />);
  for (const k of ['agents','chat','browser','todo','notes']) expect(document.querySelector(`[data-pane-kind="${k}"]`)).toBeInTheDocument(); });
it('shopping + opens a tab; closing returns to Home tab', async () => { useShellStore.getState().openWorkspace('shopping'); render(<App />);
  await userEvent.click(screen.getByRole('button', { name: 'New tab' })); expect(screen.getAllByRole('tab')).toHaveLength(2);
  expect(screen.getByRole('tab', { name: 'Home' })).toHaveAttribute('aria-selected', 'false');
  await userEvent.click(screen.getByRole('button', { name: /^Close / })); expect(document.querySelector('[data-pane-kind="products"]')).toBeInTheDocument(); });
it('admin star opens a single terminal tab', async () => { useShellStore.getState().openWorkspace('admin'); render(<App />);
  const star = screen.getByRole('button', { name: 'Logs and terminal' }); await userEvent.click(star); await userEvent.click(star);
  expect(useShellStore.getState().tabs.admin).toHaveLength(1); });
// Tooltip.test.tsx
it('shows after 1000ms of hover', () => { vi.useFakeTimers(); render(<Tooltip text="Ctrl+Alt+L"><button>Lock</button></Tooltip>);
  fireEvent.mouseEnter(screen.getByText('Lock')); act(() => { vi.advanceTimersByTime(999); }); expect(screen.queryByRole('tooltip')).toBeNull();
  act(() => { vi.advanceTimersByTime(1); }); expect(screen.getByRole('tooltip')).toHaveTextContent('Ctrl+Alt+L'); vi.useRealTimers(); });
```

- [ ] **Step 2: Run them and see them fail.** `npx vitest run src/workspace src/ui`
- [ ] **Step 3: Implement** the registry, signature, renderer, top bar, tooltip and view. Use the installed react-resizable-panels version's group, panel and handle components and its persistence option. Check its exports in `node_modules`.
- [ ] **Step 4: Run the whole suite and see it pass.** `npx vitest run`
- [ ] **Step 5: Commit.** `git commit -m "feat(prototype): workspace frame with tabs, resizable layouts, tooltips"`

---

### Task 8: Prereq gate, blur and loading states

**Files:**
- Create: `src/auth/authStore.ts`, `src/ui/BlurOverlay.tsx`, `src/ui/LoadingDots.tsx`, `src/workspace/PrereqGate.tsx`
- Modify: `src/workspace/WorkspaceView.tsx` (wrap the content in `PrereqGate`)
- Test: `src/workspace/PrereqGate.test.tsx`

**Interfaces:**
- Consumes: `useWorkspace(id).prereqs`, `system.serviceLabels`, `useShellStore.prereqPassed`/`markPrereqPassed`.
- Produces:
  - `useAuthStore`, persisted as `wos.auth`, with state `{ signedOut: string[]; signIn(svc): void; signOut(svc): void; isSignedIn(svc): boolean }`. Default: everything signed in.
  - `BlurOverlay({ children })`: blurs and dims what's behind it (`backdrop-filter: blur(8px)`) and shows its children centered.
  - `LoadingDots({ text })`: three animated dots plus `text`, with `role="status"`.
  - `PrereqGate({ workspaceId, children })`:
    - Skipped if the Workspace is in `prereqPassed`.
    - Otherwise it shows `LoadingDots` with "Checking sign-ins…" for 600 ms, then for the first signed-out prereq a small window (`role="dialog"`, title `Sign in to {label}`) with mock browser chrome and a "Sign in" button.
    - "Sign in" calls `signIn`, then the check moves to the next missing one. When none are left it calls `markPrereqPassed`. Children always render underneath.

- [ ] **Step 1: Write the failing tests**

```tsx
it('passes after the check when everything is signed in', () => { vi.useFakeTimers(); useShellStore.getState().openWorkspace('school'); render(<App />);
  expect(screen.getByRole('status')).toHaveTextContent('Checking sign-ins'); act(() => { vi.advanceTimersByTime(600); });
  expect(screen.queryByRole('status')).toBeNull(); expect(useShellStore.getState().prereqPassed).toContain('school'); vi.useRealTimers(); });
it('blocks on a signed-out service until signed in', () => { vi.useFakeTimers(); useAuthStore.getState().signOut('lms');
  useShellStore.getState().openWorkspace('school'); render(<App />); act(() => { vi.advanceTimersByTime(600); });
  expect(screen.getByRole('dialog', { name: 'Sign in to University LMS' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' })); expect(screen.queryByRole('dialog')).toBeNull();
  expect(useAuthStore.getState().isSignedIn('lms')).toBe(true); vi.useRealTimers(); });
it('does not re-check a workspace that already passed', () => { useShellStore.setState({ prereqPassed: ['school'] });
  useShellStore.getState().openWorkspace('school'); render(<App />); expect(screen.queryByRole('status')).toBeNull(); });
```

- [ ] **Step 2: Run them and see them fail.** `npx vitest run src/workspace/PrereqGate.test.tsx`
- [ ] **Step 3: Implement** as specified.
- [ ] **Step 4: Run the whole suite and see it pass.**
- [ ] **Step 5: Commit.** `git commit -m "feat(prototype): prereq sign-in gate with blur and loading states"`

---

### Task 9: Lock menu and lock enforcement

**Files:**
- Create: `src/locks/LockMenu.tsx`
- Modify:
  - `src/shell/Shell.tsx`: render `LockMenu` when `lockMenuOpen`; a 1 s interval calls `useLockStore.prune()`; when a lock-out starts on the current Workspace, call `closeWorkspace` and go Home.
  - `src/home/OpenIndicator.tsx`: inaccessible marks are dimmed and disabled.
- Test: `src/locks/LockMenu.test.tsx`

**Interfaces:**
- Consumes: `useLockStore`, `canStartLock`, `isAccessible`, `formatRemaining` (Task 4); `useShellStore` (Task 5); `system.lockPresetsMin`.
- Produces: `LockMenu`, a modal (`role="dialog"`):
  - **Title:** `Lock In — {name}` or `Lock Out — {name}`.
  - **No active lock:** buttons "25 min", "50 min", "90 min" start the lock immediately. A custom number input (`aria-label="Custom minutes"`, 1–600) plus "Start" starts a custom one. Starting a lock closes the menu.
  - **Active lock on this Workspace:** shows `{formatRemaining} left` and **no** button to end it.
  - Esc closes the menu.

- [ ] **Step 1: Write the failing tests**

```tsx
const chordL = () => { fireEvent.keyDown(window,{key:'Control'}); fireEvent.keyDown(window,{key:'Alt'}); fireEvent.keyDown(window,{key:'l',code:'KeyL'}); };
it('Ctrl+Alt+L opens the menu in School, not in Calendar', () => {
  useShellStore.getState().openWorkspace('calendar'); render(<App />); chordL(); expect(screen.queryByRole('dialog', { name: /lock/i })).toBeNull();
  cleanup(); useShellStore.getState().openWorkspace('school'); render(<App />); chordL(); expect(screen.getByRole('dialog', { name: 'Lock In — School' })).toBeInTheDocument(); });
it('lock-in blocks other workspaces but not admin, then expires', () => { vi.useFakeTimers(); vi.setSystemTime(0);
  useShellStore.getState().openWorkspace('school'); render(<App />); chordL(); fireEvent.click(screen.getByRole('button', { name: '25 min' }));
  expect(useShellStore.getState().openWorkspace('work')).toBe(false); expect(useShellStore.getState().openWorkspace('admin')).toBe(true);
  act(() => { vi.setSystemTime(25*60_000 + 1000); vi.advanceTimersByTime(1000); }); expect(useShellStore.getState().openWorkspace('work')).toBe(true); vi.useRealTimers(); });
it('lock-out kicks to home and closes the workspace', () => { useShellStore.getState().openWorkspace('personal'); render(<App />); chordL();
  fireEvent.click(screen.getByRole('button', { name: '25 min' })); expect(useShellStore.getState().view.kind).toBe('home');
  expect(useShellStore.getState().open).not.toContain('personal'); });
it('an active lock shows time left and no way to end it', () => { vi.useFakeTimers(); vi.setSystemTime(0); useShellStore.getState().openWorkspace('school');
  useLockStore.getState().start('school','in',25); render(<App />); chordL();
  expect(screen.getByText('25:00 left')).toBeInTheDocument(); expect(screen.queryByRole('button', { name: /end|unlock|stop/i })).toBeNull(); vi.useRealTimers(); });
```

- [ ] **Step 2: Run them and see them fail.** `npx vitest run src/locks/LockMenu.test.tsx`
- [ ] **Step 3: Implement** `LockMenu` and the Shell and indicator changes.
- [ ] **Step 4: Run the whole suite and see it pass.**
- [ ] **Step 5: Commit.** `git commit -m "feat(prototype): lock menu, timers and enforcement"`

---

### Task 10: Mock agents (bubbles, chat, mentions, escalation, logs, notifications)

**Files:**
- Create:
  - `src/agents/agentStore.ts`, `runtime.ts`, `mentions.ts`, `notifications.ts`, `AgentBar.tsx`, `ChatBox.tsx`
  - `src/home/NotificationStack.tsx`
- Modify:
  - `src/workspace/registry.ts` (`agents` → `AgentBar`, `chat` → `ChatBox`)
  - `src/home/HomeScreen.tsx` (bottom-right: `NotificationStack`)
  - `src/App.tsx` (start the runtime in an effect; stop it on unmount)
- Test: `src/agents/mentions.test.ts`, `notifications.test.ts`, `src/agents/agents.test.tsx`

**Interfaces:**
- Consumes: `AgentConfig`, `useConfig`; `PaneProps`; `isAccessible`, `useLockStore`; `useShellStore.openWorkspace`.
- Produces:
  - `ChatMessage { id; from: 'user' | string; text; at: number; proposal?: { agentId: string; effort: Effort; keyword: string; accepted?: boolean } }`
  - `LogEntry { at; agentId; workspaceId: WorkspaceId; text }`
  - `AgentNotification { id; workspaceId; agentId; text; at }`
  - `WorkspacePopup { id; workspaceId; agentId; text; at }`
  - `useAgentStore`, persisted as `wos.agents`:
    - state: `{ bubbles: Record<string,string>; effort: Record<string,Effort>; chats: Partial<Record<WorkspaceId, ChatMessage[]>>; drafts: Partial<Record<WorkspaceId,string>>; focusNonce: number; logs: LogEntry[]; notifications: AgentNotification[]; popups: WorkspacePopup[] }`
    - **Persistence:** saves only `chats`, and skips any Workspace whose agents all have `memory: false` (Work). Nothing from Work reaches localStorage.
    - `setBubble(agentId, ws, text)`: also logs it.
    - `setEffort(agentId, e)`, `postChat(ws, from, text, proposal?)`, `setDraft(ws, text)`
    - `acceptProposal(ws, messageId)`: sets the proposal's `accepted`, calls `setEffort`, and the agent posts `Switching to High effort for {keyword} work.`
    - `requestMention(ws, agentId)`: appends `@{agentId} ` to the draft and bumps `focusNonce`.
    - `log(entry)`: logs are capped at 500. Entries from an agent with `memory: false` are stored with text `[redacted]`.
    - `notify(n)`, `dismissNotification(id)`, `pushPopup(p)`, `dismissPopup(id)`
  - `parseMentions(text: string, agentIds: string[]): string[]`: case-insensitive `@id` tokens; unknown ids are ignored.
  - `visibleNotifications(all, locks, now, max): { shown: AgentNotification[]; hidden: number }`. Drops (holds back) notifications whose Workspace is inaccessible. Sorts by `at` ascending, so the newest is last. `shown` is the newest `max`; `hidden` counts the rest.
  - `startMockRuntime(): () => void`, using `setInterval`:
    - **Bubbles:** every 5 s, each agent moves to its next `mock.bubbles` entry.
    - **Notifications:** the first one comes at 8 s, then one every 40 s from a random agent with `mock.notifications`.
    - **Popups:** every 50 s, a random agent with `mock.popups` pushes one.
    - **Agent-to-agent chat:** every 60 s, in a Workspace with ≥ 2 agents, one agent posts a `mock.replies` line addressed `@other`.
    - **Replies:** subscribe to user chat posts. 900 ms after a user message, each mentioned agent answers:
      - The message contains the word `high` → the user asked: `setEffort('high')` and reply `Switching to High effort.`
      - Else it contains the agent's `escalateOn` keyword → reply `This is {keyword} work. Switch to High effort?` with a `proposal`. `ChatBox` renders an "Accept" button on it, which calls `acceptProposal`.
      - Otherwise → its next `mock.replies` entry.
    - `registerReplyGuard(fn: (agentId: string, ws: WorkspaceId, text: string) => string | null)`: lets later tasks veto a reply. The first guard that returns a string replaces the reply, with no escalation.
  - `AgentBar({workspaceId})`: one button per agent (`aria-label` = agent name) with its icon, an effort badge (`L`/`M`/`H`) and a bubble (`data-testid="bubble-{id}"`). Click → `requestMention`.
  - `ChatBox({workspaceId})`:
    - a message list (each message shows the agent's icon and name)
    - an input bound to `drafts[ws]` that focuses when `focusNonce` changes
    - Enter sends the message and clears the draft
  - `NotificationStack`: uses `visibleNotifications(…, notificationMax)`, newest at the bottom. Each item is a button named by its text (click → `openWorkspace` + dismiss), with a separate × (`aria-label="Dismiss"`). Dragging an item right more than 80 px (pointer events) also dismisses it. When `hidden` > 0 it shows `+{hidden} more`.

- [ ] **Step 1: Write the failing tests**

```ts
it('parses known mentions only', () => { expect(parseMentions('hey @Calculus and @nobody, @email', ['calculus','email'])).toEqual(['calculus','email']); });
// notifications.test.ts (Review Focus 5)
const n = (i: number, ws: WorkspaceId = 'school') => ({ id: `${i}`, workspaceId: ws, agentId: 'a', text: `n${i}`, at: i });
it('shows the newest 4 and counts the rest', () => { const r = visibleNotifications([1,2,3,4,5,6].map(i => n(i)), [], 10, 4);
  expect(r.shown.map(x => x.id)).toEqual(['3','4','5','6']); expect(r.hidden).toBe(2); });
it('holds back a locked workspace and releases it after the lock', () => {
  const locks = startLock([], 'shopping', 'out', 25, 0); const all = [n(1), n(2, 'shopping')];
  expect(visibleNotifications(all, locks, 1000, 4).shown.map(x => x.id)).toEqual(['1']);
  expect(visibleNotifications(all, locks, 25*60_000, 4).shown.map(x => x.id)).toEqual(['1','2']); });
```
```tsx
it('clicking an agent inserts its mention and focuses the chat input', async () => { useShellStore.setState({ prereqPassed: ['school'] });
  useShellStore.getState().openWorkspace('school'); render(<App />); await userEvent.click(screen.getByRole('button', { name: 'Calculus' }));
  const input = screen.getByRole('textbox', { name: 'Message' }); expect(input).toHaveValue('@calculus '); expect(input).toHaveFocus(); });
const send = (text: string) => { const box = screen.getByRole('textbox', { name: 'Message' });
  fireEvent.change(box, { target: { value: text } }); fireEvent.keyDown(box, { key: 'Enter' }); act(() => { vi.advanceTimersByTime(900); }); };
it('assignment work proposes High; accepting switches and announces', () => { vi.useFakeTimers(); useShellStore.setState({ prereqPassed: ['school'] });
  useShellStore.getState().openWorkspace('school'); render(<App />); send('@calculus start the assignment');
  expect(screen.getByText('This is assignment work. Switch to High effort?')).toBeInTheDocument(); expect(useAgentStore.getState().effort.calculus).toBe('medium');
  fireEvent.click(screen.getByRole('button', { name: 'Accept' })); expect(screen.getByText(/Switching to High effort for assignment work/)).toBeInTheDocument();
  expect(useAgentStore.getState().effort.calculus).toBe('high'); vi.useRealTimers(); });
it('asking for high switches straight away', () => { vi.useFakeTimers(); useShellStore.setState({ prereqPassed: ['school'] });
  useShellStore.getState().openWorkspace('school'); render(<App />); send('@physics use high effort');
  expect(useAgentStore.getState().effort.physics).toBe('high'); vi.useRealTimers(); });
it('work agents leave no trace in storage or logs', () => { useAgentStore.getState().postChat('work', 'user', 'secret thing');
  useAgentStore.getState().log({ at: 1, agentId: 'org', workspaceId: 'work', text: 'read policy X' });
  expect(localStorage.getItem('wos.agents') ?? '').not.toMatch(/secret thing/); expect(useAgentStore.getState().logs.at(-1)?.text).toBe('[redacted]'); });
it('bubbles rotate every 5s', () => { vi.useFakeTimers(); useShellStore.setState({ prereqPassed: ['school'] }); useShellStore.getState().openWorkspace('school'); render(<App />);
  const first = screen.getByTestId('bubble-calculus').textContent; act(() => { vi.advanceTimersByTime(5000); });
  expect(screen.getByTestId('bubble-calculus').textContent).not.toBe(first); vi.useRealTimers(); });
it('home stack shows 4 and "+2 more"', () => { for (let i = 1; i <= 6; i++) useAgentStore.getState().notify({ id:`${i}`, workspaceId:'school', agentId:'calculus', text:`note ${i}`, at:i });
  render(<App />); expect(screen.getAllByRole('button', { name: /^note \d$/ })).toHaveLength(4); expect(screen.getByText('+2 more')).toBeInTheDocument(); });
```

- [ ] **Step 2: Run them and see them fail.** `npx vitest run src/agents`
- [ ] **Step 3: Implement** the store, runtime, mentions, notifications, `AgentBar`, `ChatBox` and `NotificationStack`, and register the panes.
- [ ] **Step 4: Run the whole suite and see it pass.**
- [ ] **Step 5: Commit.** `git commit -m "feat(prototype): mock agents with bubbles, chat, mentions, escalation, notifications"`

---

### Task 11: Music overlay

**Files:**
- Create: `src/music/musicStore.ts`, `shuffle.ts`, `honeycomb.ts`, `MusicOverlay.tsx`, `LibraryGrid.tsx`, `src/mock/library.ts`
- Modify:
  - `src/input/useShortcuts.ts`: map `playPause`/`prevTrack`/`nextTrack` to the music store.
  - `src/shell/Shell.tsx`: render `MusicOverlay` always. When `musicVisible`, set `data-raised="true"` on `NotificationStack` and `WorkspacePopups` (Task 12) so they stack above the overlay.
- Test: `src/music/shuffle.test.ts`, `honeycomb.test.ts`, `src/music/MusicOverlay.test.tsx`

**Interfaces:**
- Produces:
  - `type ShuffleMode = 'off'|'shuffle'|'repeat-context'|'repeat-track'`
  - `cycleShuffle(m: ShuffleMode, dir: 1|-1): ShuffleMode`: the order is off → shuffle → repeat-context → repeat-track → off.
  - `honeycombSlots(n): {q:number; r:number}[]`: axial coordinates, center first, then ring 1 (6), ring 2 (12) and so on; unique.
  - `hexDistance(a, b): number`
  - `rankByUse<T extends {id:string; name:string}>(items: T[], counts: Record<string,number>): T[]`: descending by count, ties by name.
  - `LibraryItem { id; name; kind:'playlist'|'album'; color: string; tracks: string[] }`. `mock/library.ts` holds 12 items.
  - `useMusicStore`, persisted as `wos.music`, with state `{ currentId; trackIndex; playing; shuffle: ShuffleMode; playCounts: Record<string,number>; select(id): void; playPause(); next(); prev(); cycle(dir) }`. `select` increments `playCounts[id]` and starts playing.
  - `MusicOverlay`, fixed bottom-right, `data-visible` from `musicVisible`, sliding off-screen when hidden:
    - **Cover:** a gradient from `color` (`aria-label="Cover"`) plus a shuffle mode label. Wheel on it → `cycle(deltaY > 0 ? 1 : -1)`. Middle click (`auxclick`, `button === 1`) → grid view with a fade.
    - **Controls:** prev, play/pause, next, each in a `Tooltip` showing its shortcut: `Super+[`, `Super+P`, `Super+]`.
  - `LibraryGrid`: a honeycomb of `rankByUse` items placed in `honeycombSlots` order. Click → `select` and back to cover view.

- [ ] **Step 1: Write the failing tests**

```ts
it('cycles shuffle both ways', () => { expect(cycleShuffle('off',1)).toBe('shuffle'); expect(cycleShuffle('repeat-track',1)).toBe('off'); expect(cycleShuffle('off',-1)).toBe('repeat-track'); });
it('fills the honeycomb center-out', () => { const s = honeycombSlots(7); expect(s[0]).toEqual({ q:0, r:0 });
  expect(s.slice(1).every(x => hexDistance(x, { q:0, r:0 }) === 1)).toBe(true); expect(new Set(s.map(x => `${x.q},${x.r}`)).size).toBe(7);
  expect(hexDistance(honeycombSlots(8)[7], { q:0, r:0 })).toBe(2); });
it('ranks by play count then name', () => { expect(rankByUse([{id:'a',name:'B'},{id:'b',name:'A'},{id:'c',name:'C'}], { c: 3 }).map(x => x.id)).toEqual(['c','b','a']); });
```
```tsx
it('Alt+S toggles the overlay', () => { render(<App />); fireEvent.keyDown(window,{key:'Alt'}); fireEvent.keyDown(window,{key:'s',code:'KeyS'});
  expect(screen.getByTestId('music-overlay')).toHaveAttribute('data-visible','true'); });
it('wheel on the cover cycles shuffle; middle click opens the grid with the most played first', () => {
  useMusicStore.setState({ playCounts: { [library[5].id]: 9 } }); useShellStore.setState({ musicVisible: true }); render(<App />);
  fireEvent.wheel(screen.getByLabelText('Cover'), { deltaY: 100 }); expect(useMusicStore.getState().shuffle).toBe('shuffle');
  fireEvent(screen.getByLabelText('Cover'), new MouseEvent('auxclick', { bubbles: true, button: 1 }));
  expect(screen.getAllByTestId('grid-item')[0]).toHaveTextContent(library[5].name); });
it('Alt+P and Alt+] control playback', () => { render(<App />); fireEvent.keyDown(window,{key:'Alt'});
  fireEvent.keyDown(window,{key:'p',code:'KeyP'}); expect(useMusicStore.getState().playing).toBe(true);
  fireEvent.keyDown(window,{key:']',code:'BracketRight'}); expect(useMusicStore.getState().trackIndex).toBe(1); });
```

- [ ] **Step 2: Run them and see them fail.** `npx vitest run src/music`
- [ ] **Step 3: Implement** the music modules and the overlay, and wire the shortcuts.
- [ ] **Step 4: Run the whole suite and see it pass.**
- [ ] **Step 5: Commit.** `git commit -m "feat(prototype): music overlay with shuffle wheel and honeycomb library"`

---

### Task 12: School and Work panes

**Files:**
- Create:
  - `src/school/todo.ts`, `todoStore.ts`, `notesStore.ts`, `export.ts`
  - `src/mock/school.ts`, `src/mock/work.ts`
  - `src/panes/TodoPane.tsx`, `NotesPane.tsx`, `BrowserPane.tsx`, `EmailPane.tsx`, `WorkTabsPane.tsx`
  - `src/tabs/NoteEditorTab.tsx`
  - `src/workspace/WorkspacePopups.tsx`
- Modify:
  - `src/workspace/registry.ts`: panes `todo`, `notes`, `browser`, `email`, `workTabs`; tabs `noteEditor` and `browser` (a full-size `BrowserPane`)
  - `src/workspace/WorkspaceView.tsx`: render `WorkspacePopups`
  - `src/App.tsx`: call `registerReplyGuard(aiGuard)` once
- Test: `src/school/todo.test.ts`, `src/school/export.test.ts`, `src/panes/school.test.tsx`, `src/panes/work.test.tsx`

**Interfaces:**
- Consumes: `PaneProps`/`TabProps`, `openTab` (Task 5), `useAgentStore.popups`/`dismissPopup` (Task 10), `musicVisible` (Task 11).
- Produces:
  - `type DueColor = 'dark-red'|'light-red'|'yellow'|'green'`
  - `dueColor(dueAt: number, now: number): DueColor`, based on whole calendar days between local start-of-day of `now` and of `dueAt`: ≤ 0 → dark-red, 1–3 → light-red, 4–7 → yellow, > 7 → green.
  - `sortByDue<T extends {dueAt:number}>(items: T[]): T[]`
  - `TodoItem { id; classId; title; dueAt; aiAllowed: boolean }`. `classId` equals the class agent's id (`calculus` and so on).
  - `useTodoStore`, persisted as `wos.todos`, with state `{ items: TodoItem[]; toggleAi(id): void }`. Seeded from `mock/school.ts` relative to `Date.now()` at first load, with every `aiAllowed: true`.
  - `aiGuard(agentId, ws, text): string | null`: when the text names (case-insensitive) the title of one of that agent's class todos whose `aiAllowed` is false, returns `AI isn't allowed on {title}. I'll keep tracking it, but I can't work on it.` Otherwise null.
  - `useNotesStore`, persisted as `wos.notes`, with state `{ byClass: Record<string, { agentNotes: string; userNotes: {id; title; body}[]; files: string[] }>; setAgentNotes; addUserNote(classId); updateUserNote(classId, id, patch) }`
  - `toMarkdown(title: string, body: string): string`: returns `# {title}\n\n{body}\n`.
  - `toDocxBlob(title, body): Promise<Blob>`: uses `docx`, with one paragraph per line and the title as Heading 1.
  - `printAsPdf(title, body): void`: opens a print window.
  - `download(name: string, blob: Blob): void`
  - `TodoPane`: rows sorted by due date, each with a color marker (`data-color`), title, due date, and an AI toggle (`aria-label="AI allowed: {title}"`, `aria-pressed`).
  - `NotesPane`: one row per class. Click opens a `noteEditor` tab with `{ classId }`. The title is the class name.
  - `NoteEditorTab`: holds
    - agent notes (editable)
    - the user's notes list and editor, plus "New note"
    - the materials folder list
    - an "Export" menu: Markdown, PDF, DOCX
  - `BrowserPane`: an internal tab strip (mock tabs; the first is named by the pane's `label`, else "New tab"), a URL field, and a placeholder body reading `Live web view arrives with the Electron shell (Phase 2)`.
  - `WorkTabsPane`: internal tabs "Browser" and "Project". Project is a mock file tree plus a code view.
  - `EmailPane`: a mock inbox list, a `View only` badge, and no compose, reply or agent actions.
  - `WorkspacePopups({ workspaceId })`: bottom-right of the Workspace; auto-dismiss after 8 s; `data-raised` when `musicVisible`.

- [ ] **Step 1: Write the failing tests**

```ts
const now = new Date(2026, 11, 9, 10).getTime(); const at = (d: number, h = 12) => new Date(2026, 11, 9 + d, h).getTime();
it.each([[-1,'dark-red'],[0,'dark-red'],[1,'light-red'],[3,'light-red'],[4,'yellow'],[7,'yellow'],[8,'green']])('due in %i days → %s', (d, c) => {
  expect(dueColor(at(d as number), now)).toBe(c); });
it('due tonight is still today', () => { expect(dueColor(at(0, 23), now)).toBe('dark-red'); });
it('exports markdown', () => { expect(toMarkdown('Week 1', 'Line')).toBe('# Week 1\n\nLine\n'); });
it('exports docx', async () => { const b = await toDocxBlob('Week 1', 'Line'); expect(b.size).toBeGreaterThan(0);
  expect(b.type).toBe('application/vnd.openxmlformats-officedocument.wordprocessingml.document'); });
```
```tsx
// school.test.tsx (prereqPassed set; open school)
it('todo rows carry colors and the AI flag toggles and persists', async () => { /* first row data-color is defined;
  click AI toggle → aria-pressed false; JSON.parse(localStorage['wos.todos']).state.items[0].aiAllowed === false */ });
it('clicking a class note opens a note editor tab', async () => { /* within the [data-pane-kind="notes"] section (the agent bar also has a
  'Calculus' button), click 'Calculus' → tab 'Calculus' has aria-selected true, Export button present */ });
it('agents refuse work on an item whose AI flag is off', () => { /* fake timers; toggleAi on the first calculus todo; send
  '@calculus help with {its title}' → after 900ms the reply starts "AI isn't allowed on"; no Accept button; effort stays medium */ });
it('email popup appears bottom-right and can be dismissed', () => { /* pushPopup for school → text visible → click dismiss → gone */ });
// work.test.tsx
it('switches between Browser and Project tabs', async () => { /* click 'Project' tab → file tree visible */ });
it('work email is view only', () => { /* 'View only' visible; no button matching /compose|reply|send/i in email pane */ });
```

- [ ] **Step 2: Run them and see them fail.** `npx vitest run src/school src/panes`
- [ ] **Step 3: Implement** the modules and panes, and register them.
- [ ] **Step 4: Run the whole suite and see it pass.**
- [ ] **Step 5: Commit.** `git commit -m "feat(prototype): school todo/notes/export, browser placeholder, work tabs and view-only email"`

---

### Task 13: Personal app field, random clusters, side drawer

**Files:**
- Create:
  - `src/personal/rng.ts`, `clusters.ts`, `appTagStore.ts`, `SideDrawer.tsx`
  - `src/mock/apps.ts`
  - `src/panes/AppField.tsx`
  - `src/ui/ContextMenu.tsx`
- Modify:
  - `src/workspace/registry.ts` (`appField` → `AppField`)
  - `src/workspace/WorkspaceView.tsx` (render `SideDrawer` when `drawer`)
- Test: `src/personal/clusters.test.ts`, `src/panes/AppField.test.tsx`

**Interfaces:**
- Produces:
  - `mulberry32(seed: number): () => number`
  - `AppItem { id; name; icon; source: 'app'|'steam'|'gamepass'; lastPlayed?: number }`. `mock/apps.ts` holds about 24 apps, including discord, gmail, chrome, and 5 games split across Steam and Game Pass.
  - `centerSet(apps: AppItem[]): AppItem[]`: discord, gmail, chrome, plus the 3 games with the most recent `lastPlayed`.
  - `PlacedIcon { appId; x; y; size }`
  - `ClusterLayout { center: PlacedIcon[]; groups: { scale: number; icons: PlacedIcon[] }[] }`
  - `buildClusters(apps: AppItem[], rng: () => number, bounds: {w:number; h:number}, avoid?: Rect[]): ClusterLayout`, with `Rect {x,y,w,h}`. The base icon is 56 px. Algorithm:

```
1. Shuffle (Fisher–Yates with rng) every app not in centerSet.
2. Split into groups: size = min(randInt(2,6), remaining); if remaining - size === 1 then size += (size < 6 ? 1 : -1).
3. Each group: scale = 0.75 + rng() * 0.6; icons hex-packed around the group centre, spacing size*1.15.
4. Centre cluster at bounds centre (scale 1.2).
5. Each group centre: up to 200 rng tries inside bounds (margin 24); accept the first whose bbox (padding 24)
   overlaps neither the centre bbox, any placed group bbox, nor `avoid`; otherwise keep the try with least overlap.
```
  - `useAppTagStore`, persisted as `wos.apps`, with state `{ tags: Record<string, WorkspaceId>; setTag(appId, ws) }`. Untagged means personal.
  - `AppField`:
    - Builds its layout on mount with seed `Date.now()`, so the groups are new every time the Personal Home tab opens, and keeps it until unmount. Size comes from a ResizeObserver; the fallback is 1600×900.
    - Shows only apps tagged personal, with absolute-positioned icon buttons (`aria-label` = app name).
    - Click → toast `Launching {name}`; Game Pass games say `Launching {name} in the Windows VM`.
    - Right-click → `ContextMenu` → "Move to workspace" `<select aria-label="Move {name} to">` → `setTag`.
  - `ContextMenu({ x, y, onClose, children })`: positioned, and closes on outside click or Esc. Reused in Task 15.
  - `SideDrawer`: an arrow handle (`aria-label="Open drawer"`) at the right edge, near the bottom. Click slides out a panel containing `TBD`.

- [ ] **Step 1: Write the failing tests**

```ts
const apps = mockApps; const bounds = { w: 1600, h: 900 };
const bbox = (g: {icons: PlacedIcon[]}) => /* min/max of icon x,y,size */ ...;
it('is deterministic per seed and varies across seeds', () => {
  expect(buildClusters(apps, mulberry32(1), bounds)).toEqual(buildClusters(apps, mulberry32(1), bounds));
  expect(buildClusters(apps, mulberry32(1), bounds)).not.toEqual(buildClusters(apps, mulberry32(2), bounds)); });
it('places every non-centre app exactly once, in groups of 2–6', () => { const L = buildClusters(apps, mulberry32(3), bounds);
  const ids = L.groups.flatMap(g => g.icons.map(i => i.appId)); const centre = centerSet(apps).map(a => a.id);
  expect(new Set(ids).size).toBe(ids.length); expect(ids.length + centre.length).toBe(apps.length);
  expect(L.groups.every(g => g.icons.length >= 2 && g.icons.length <= 6)).toBe(true); });
it('centre holds discord, gmail, chrome and the 3 most recent games', () => {
  const threeMostRecentGameIds = apps.filter(a => a.source !== 'app').sort((a, b) => b.lastPlayed! - a.lastPlayed!).slice(0, 3).map(a => a.id);
  expect(centerSet(apps).map(a => a.id)).toEqual(['discord','gmail','chrome', ...threeMostRecentGameIds]); });
it('scales stay in range and groups do not overlap', () => { const L = buildClusters(apps, mulberry32(4), bounds);
  expect(L.groups.every(g => g.scale >= 0.75 && g.scale <= 1.35)).toBe(true); /* pairwise bbox intersection is empty */ });
```
```tsx
it('moving an app to another workspace removes it from Personal', async () => { /* open personal (prereqPassed), right-click 'Spotify',
  select 'design' in 'Move Spotify to' → queryByRole('button',{name:'Spotify'}) is null */ });
it('reshuffles each time the Home tab opens', () => { /* render, record positions, open+close a tab (remount), positions differ (mock Date.now) */ });
it('drawer opens to TBD', async () => { /* click 'Open drawer' → 'TBD' visible */ });
```

- [ ] **Step 2: Run them and see them fail.** `npx vitest run src/personal src/panes/AppField.test.tsx`
- [ ] **Step 3: Implement** the modules and components, and register them.
- [ ] **Step 4: Run the whole suite and see it pass.**
- [ ] **Step 5: Commit.** `git commit -m "feat(prototype): personal app field with random clusters, workspace tags and side drawer"`

---

### Task 14: Design ideas board and Calendar view

**Files:**
- Create:
  - `src/ideas/ideas.ts`, `ideasStore.ts`
  - `src/calendar/events.ts`, `calendarStore.ts`, `src/mock/events.ts`
  - `src/panes/IdeasPane.tsx`, `CalendarPane.tsx`
- Modify: `src/workspace/registry.ts` (`ideas`, `calendar`), `src/agents/runtime.ts` (idea proposals, calendar facts)
- Test: `src/ideas/ideas.test.ts`, `src/calendar/events.test.ts`, `src/panes/design-calendar.test.tsx`

**Interfaces:**
- Produces:
  - `type IdeaStatus = 'not-started'|'in-progress'|'stuck'|'completed'`
  - `statusColor(s): 'red'|'yellow'|'orange'|'green'`
  - `nextStatus(s)`: cycles not-started → in-progress → stuck → completed → not-started.
  - `Idea { id; text; status: IdeaStatus; author: 'user'|string }`
  - `Proposal { id; agentId; op: 'add'|'remove'; text?: string; ideaId?: string }`
  - Runtime hook: every 45 s, an agent with `mock.ideaProposals` calls `useIdeasStore.getState().propose({ agentId, op: 'add', text })` with its next line.
  - `useIdeasStore`, persisted as `wos.ideas`, with state `{ ideas; proposals; agentStanding: boolean; add(text, author?); remove(id); setStatus(id, s); propose(p: Omit<Proposal,'id'>); approve(id); reject(id); setStanding(b) }`. `propose` applies the change immediately when `agentStanding` is on; otherwise it queues it.
  - `CalendarEvent { id; title; start: string /* YYYY-MM-DD */; end?: string; sourceWs: WorkspaceId }`
  - `mergeEvents(existing: CalendarEvent[], incoming: CalendarEvent[]): CalendarEvent[]`: the dedupe key is the title (trimmed, lowercased, whitespace collapsed) plus `start`; the first one is kept.
  - `IdeasPane`:
    - rows with a status dot (`data-color`; click → `nextStatus`), text and remove ×
    - an add input (`aria-label="New idea"`)
    - a "Proposals" section with Approve/Reject
    - a toggle `Let agents edit without asking`
  - `useCalendarStore`, persisted as `wos.calendar`, with state `{ events: CalendarEvent[]; ingest(incoming: CalendarEvent[]): CalendarEvent[] }`. `ingest` merges with `mergeEvents`, returns only the events that were new, and the planner agent posts `Added {title} on {start}.` in the Calendar chat for each. Seeded on first load by ingesting the mock events (which include one duplicate).
  - Runtime hook (modify `src/agents/runtime.ts`): every 55 s, ingest the next mock "date fact" from `mock/events.ts` (the list repeats one, so dedupe shows). Work facts carry only title, date and time.
  - `CalendarPane`: a "productivity" header; a month grid for the current month, one cell per day (`data-day`); event dots colored by `sourceWs`; multi-day events drawn as bars.

- [ ] **Step 1: Write the failing tests**

```ts
it('maps status colours and cycles', () => { expect(statusColor('stuck')).toBe('orange'); expect(statusColor('completed')).toBe('green');
  expect(nextStatus('completed')).toBe('not-started'); });
it('queues agent proposals unless standing permission is on', () => { const s = useIdeasStore.getState();
  s.propose({ agentId:'designer', op:'add', text:'Dark dial' }); expect(useIdeasStore.getState().ideas.some(i => i.text==='Dark dial')).toBe(false);
  useIdeasStore.getState().approve(useIdeasStore.getState().proposals[0].id); expect(useIdeasStore.getState().ideas.some(i => i.text==='Dark dial')).toBe(true);
  useIdeasStore.getState().setStanding(true); useIdeasStore.getState().propose({ agentId:'designer', op:'add', text:'Glow' });
  expect(useIdeasStore.getState().ideas.some(i => i.text==='Glow')).toBe(true); });
it('dedupes same title same day, keeps different days', () => {
  const e = (id: string, title: string, start: string) => ({ id, title, start, sourceWs: 'school' as const });
  expect(mergeEvents([e('1','Essay due','2026-12-11')], [e('2','  essay   DUE ','2026-12-11'), e('3','Essay due','2026-12-12')]).map(x => x.id)).toEqual(['1','3']); });
```
```tsx
it('ingest announces new events only', () => { const e = { id:'x', title:'Exam', start:'2026-12-15', sourceWs:'school' as const };
  expect(useCalendarStore.getState().ingest([e])).toHaveLength(1); expect(useCalendarStore.getState().ingest([{ ...e, id:'y' }])).toHaveLength(0);
  expect(useAgentStore.getState().chats.calendar?.filter(m => m.text === 'Added Exam on 2026-12-15.')).toHaveLength(1); });
it('calendar renders every day of the month and shows an event', () => { /* open calendar; count [data-day] === days in current month; mock event title visible */ });
it('ideas: add, cycle status, remove', async () => { /* type in 'New idea' + Enter → row; click dot → data-color 'yellow'; click remove → gone */ });
```

- [ ] **Step 2: Run them and see them fail.** `npx vitest run src/ideas src/calendar src/panes/design-calendar.test.tsx`
- [ ] **Step 3: Implement** the modules and panes, and register them.
- [ ] **Step 4: Run the whole suite and see it pass.**
- [ ] **Step 5: Commit.** `git commit -m "feat(prototype): design ideas board with agent proposals and calendar month view"`

---

### Task 15: Shopping (browser tabs, send to agent, interested list, wardrobe)

**Files:**
- Create:
  - `src/shopping/extract.ts`, `productsStore.ts`, `wardrobeStore.ts`, `thumbnail.ts`
  - `src/mock/productPages.ts`
  - `src/panes/ProductsPane.tsx`, `WardrobePane.tsx`
- Modify:
  - `src/workspace/TopBar.tsx`:
    - in Shopping, `+` opens the next mock product page (round-robin) as `{kind:'browser', title: page.title, params:{url}}`
    - right-clicking a browser tab opens a `ContextMenu` with "Send to agent"
  - `src/workspace/registry.ts` (`products`, `wardrobe`)
  - `src/agents/runtime.ts` (agent finds)
- Test: `src/shopping/extract.test.ts`, `thumbnail.test.ts`, `wardrobeStore.test.ts`, `src/panes/shopping.test.tsx`

**Interfaces:**
- Consumes: `ContextMenu` (Task 13), `BlurOverlay` and `LoadingDots` (Task 8), `openTab` (Task 5).
- Produces:
  - `MockPage { url; title; store; productName; price: number; shipping: number; tax: number; currency: 'CAD' }`
  - `extractProduct(page: MockPage): Product`
  - `Product { id; url; name; store; price: number; currency; addedBy: 'user'|'agent' }`. The price is **before shipping and tax**.
  - Agent finds (modify `src/agents/runtime.ts`): every 70 s the stylist adds the next mock page not yet in the list with `addedBy: 'agent'` and posts `Found {name} at {store}.` `ProductsPane` tags those rows "found by agent".
  - `formatPrice(p: Product): string` returns `$59.99`.
  - `useProductsStore`, persisted as `wos.products`, with state `{ items: Product[]; add(p): boolean; remove(id) }`. `add` returns false and skips a duplicate `url`.
  - Send-to-agent flow: right-click tab → "Send to agent" shows `BlurOverlay` + `LoadingDots` reading `Shopping agent is reading {title}…`. After 1200 ms, `add(extractProduct(page))` runs and the stylist posts a chat line.
  - `fitWithin(w, h, max): {w,h}`: keeps the aspect ratio and never upscales.
  - `makeThumbnail(file: File, max = 256): Promise<string>` (canvas → JPEG data URL at 0.8)
  - `useWardrobeStore`, persisted as `wos.wardrobe` via a custom storage wrapper, with state `{ photos: {id; dataUrl}[]; error: string|null; add(dataUrl); remove(id) }`. If `setItem` throws, it sets `error = 'Storage full. Remove some photos.'` and doesn't crash.
  - `ProductsPane`: rows with name, store, `formatPrice`, an open button (opens a tab) and remove.
  - `WardrobePane`: "Add photos" (file input, multiple, `image/*`), a thumbnail grid with remove, and the `error` message.

- [ ] **Step 1: Write the failing tests**

```ts
it('extracts price before shipping and tax', () => { const p = extractProduct({ url:'u', title:'t', store:'Store', productName:'Jacket', price:59.99, shipping:8, tax:7.8, currency:'CAD' });
  expect(p.price).toBe(59.99); expect(formatPrice(p)).toBe('$59.99'); });
it('fits images within 256 without upscaling', () => { expect(fitWithin(1024,768,256)).toEqual({ w:256, h:192 }); expect(fitWithin(100,50,256)).toEqual({ w:100, h:50 }); });
it('reports a full storage instead of crashing', () => { const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('full','QuotaExceededError'); });
  expect(() => useWardrobeStore.getState().add('data:image/jpeg;base64,xx')).not.toThrow();
  expect(useWardrobeStore.getState().error).toBe('Storage full. Remove some photos.'); spy.mockRestore(); });
```
```tsx
it('sending a tab to the agent adds the product once', () => { /* fake timers; open shopping (prereqPassed); click 'New tab';
  contextMenu on the second getAllByRole('tab'); click 'Send to agent'; status text matches /Shopping agent is reading/; advance 1200ms;
  products pane shows name and '$'; repeat send → still one row */ });
```

- [ ] **Step 2: Run them and see them fail.** `npx vitest run src/shopping src/panes/shopping.test.tsx`
- [ ] **Step 3: Implement** the modules, the panes and the TopBar changes. Mock `makeThumbnail` in the component tests (jsdom has no canvas).
- [ ] **Step 4: Run the whole suite and see it pass.**
- [ ] **Step 5: Commit.** `git commit -m "feat(prototype): shopping tabs, send-to-agent product capture, wardrobe"`

---

### Task 16: Admin console, usage ring, terminal, files

**Files:**
- Create:
  - `src/panes/AdminConsole.tsx`
  - `src/admin/UsageRing.tsx`, `src/admin/terminal.ts`
  - `src/tabs/TerminalTab.tsx`, `src/tabs/FilesTab.tsx`
  - `src/mock/usage.ts`, `src/mock/files.ts`
- Modify: `src/workspace/registry.ts` (pane `adminConsole`; tabs `terminal`, `files`)
- Test: `src/admin/terminal.test.ts`, `src/admin/UsageRing.test.tsx`, `src/tabs/admin-tabs.test.tsx`

**Interfaces:**
- Consumes: `useAgentStore` (logs, chat, bubbles), `useAuthStore` (Task 8), `Tooltip` (Task 7), `openTab`.
- Produces:
  - `Usage = { fiveHour?: { usedPercentage: number; resetsAt: number }; sevenDay?: { usedPercentage: number; resetsAt: number } } | null`. `mock/usage.ts` gives 42 % (5-hour) and 18 % (weekly).
  - `UsageRing({ usage })`:
    - The arc shows the 5-hour percentage, or empty when it's missing.
    - Hovering shows a tooltip with two lines: `5-hour: {n}% · resets {time}` and `Weekly: {n}% · resets {weekday}`. A missing window reads `5-hour: no data`, and `usage === null` reads `No data`.
  - `runCommand(input: string, ctx: { services: string[]; agents: string[]; signIn(s): void; signOut(s): void }): { output: string[]; clear?: boolean }`. `TerminalTab` builds `ctx` from the keys of `system.serviceLabels`, every agent id in config, and `useAuthStore`. Commands:
    - `help`: lists the commands.
    - `clear`: `clear: true`.
    - `agents`: one id per line.
    - `signin <svc>` / `signout <svc>`: on success prints `signed in: lms` or `signed out: lms`; an unknown service prints `unknown service: x`.
    - Anything else prints `command not found: x`.
  - `AdminConsole`, laid out as in sketch 8:
    - a large admin avatar with a bubble
    - a chat input (`aria-label="Message admin"`) with the latest admin reply card below it
    - the `UsageRing` at the bottom left
    - a Files button (`aria-label="Files"`) at the bottom right that opens a `files` tab
  - `TerminalTab`:
    - a log stream from `logs`, filtered by `<select aria-label="Filter logs">` (All or one agent)
    - a command input (`aria-label="Command"`) that calls `runCommand` and shows its output
  - `FilesTab`: an expandable mock tree (Documents, Notes/<class>, Projects).

- [ ] **Step 1: Write the failing tests**

```ts
const ctx = { services:['lms','github'], agents:['admin','calculus'], signIn: vi.fn(), signOut: vi.fn() };
it('signs out a known service', () => { expect(runCommand('signout lms', ctx).output).toEqual(['signed out: lms']); expect(ctx.signOut).toHaveBeenCalledWith('lms'); });
it('rejects unknown services and commands', () => { expect(runCommand('signin foo', ctx).output).toEqual(['unknown service: foo']);
  expect(runCommand('rm -rf /', ctx).output).toEqual(['command not found: rm']); });
it('clears and lists agents', () => { expect(runCommand('clear', ctx).clear).toBe(true); expect(runCommand('agents', ctx).output).toEqual(['admin','calculus']); });
```
```tsx
it('usage ring hover shows both windows; null shows No data', () => { /* fake timers; render <UsageRing usage={mock}/>; hover 1000ms →
  tooltip contains '5-hour: 42%' and 'Weekly: 18%'; rerender usage={null} → 'No data'; usage={{ sevenDay: … }} → '5-hour: no data' */ });
it('terminal filters logs by agent and runs commands', async () => { /* seed logs for calculus and email; open admin; click 'Logs and terminal';
  select 'calculus' → only calculus lines; type 'signout lms' Enter → 'signed out: lms' and useAuthStore.isSignedIn('lms') false */ });
it('files button opens the files tab with an expandable tree', async () => { /* click 'Files' → tab; click 'Documents' → child visible */ });
```

- [ ] **Step 2: Run them and see them fail.** `npx vitest run src/admin src/tabs/admin-tabs.test.tsx`
- [ ] **Step 3: Implement** the modules and components, and register them.
- [ ] **Step 4: Run the whole suite and see it pass.**
- [ ] **Step 5: Commit.** `git commit -m "feat(prototype): admin console, usage ring, terminal and files"`

---

### Task 17: Visual pass, README, end-to-end check

**Files:**
- Create: `prototype/README.md`, `prototype/scripts/smoke.mjs`, root `README.md`
- Modify: any component CSS (styling only)

**Interfaces:**
- Consumes: everything above. No new runtime interfaces.

- [ ] **Step 1: Visual pass.** Invoke the `frontend-design` skill and refine the look inside the existing tokens. Keep it modern dark, sharp, with a 4 px radius, serif titles and mono body. Don't copy anything from the sketches. Restyling must not change test ids, roles or labels.
- [ ] **Step 2: Write `prototype/README.md`**:
  - install / dev / test / build commands
  - a key map table (Alt stands in for Win; full-screen tries the real Win key)
  - how to edit `src/config/*.json` live
  - how to create a git-ignored `src/config/local.json` (with an example that renames a class agent)
  - what's mocked

  Also write a root `README.md` pointing to the spec, the plan and the prototype.
- [ ] **Step 3: Write `scripts/smoke.mjs`.**
  - Load the preinstalled Playwright with `createRequire(import.meta.url)('playwright')`. Don't add it to `package.json` and don't run `playwright install`.
  - The script starts its own server (`npx vite preview --port 4173 --strictPort`), polls until it answers, and kills it on exit.
  - Chromium at 1600×900, `deviceScaleFactor: 1`.
  - On Home: hold Alt 300 ms, move the mouse toward each orb, and release. In each Workspace, wait out the prereq check and save a screenshot to `$SMOKE_OUT/<ws>.png`.
  - Also capture Home with the dial open and the music overlay.
  - **`--hmr` mode** (the "config edits update the UI live" check): start `npx vite --port 5173 --strictPort` instead, open School, rewrite `src/config/workspaces/school.json` with `name: "School HMR"`, wait up to 5 s for that text, then restore the file byte for byte (in a `finally`).
  - Fail if any console error is logged.
- [ ] **Step 4: Run the full verification**

Run: `npm run typecheck && npx vitest run && npm run build && SMOKE_OUT=/tmp/claude-0/s/757766995860/scratchpad/smoke node scripts/smoke.mjs && node scripts/smoke.mjs --hmr`
Expected: typecheck clean, all tests pass, the build succeeds, the smoke run exits 0 with 9 screenshots and no console errors, the HMR run exits 0, and `git status` shows `school.json` unchanged.

- [ ] **Step 5: Review the screenshots** against sketches 1–8 for layout: pane positions, Home elements, overlay placement. Fix any mismatches.
- [ ] **Step 6: Commit and push.** `git add -A && git commit -m "docs(prototype): README, smoke script, visual pass" && git push`
