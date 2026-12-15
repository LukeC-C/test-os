import { parseConfig } from './schema';
import { defaultRaw } from './defaults';

const wsRaw = (raw: ReturnType<typeof defaultRaw>, id: string) =>
  raw.workspaces.find((w) => (w as { id: string }).id === id) as any;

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

it('sends Google sign-in to Chrome by default, since Google refuses it in panes (risk check #7)', () => {
  const r = parseConfig(defaultRaw());
  expect(r.ok && r.config.system.chromeOnly).toEqual(['accounts.google.com']);
});

it('rejects a Chrome-only entry that is not a host name', () => {
  const raw = defaultRaw();
  (raw.system as any).chromeOnly = ['https://accounts.google.com/'];
  expect(parseConfig(raw).ok).toBe(false);
});

it('rejects a bubble over 8 words', () => {
  const raw = defaultRaw();
  (raw.workspaces[0] as any).agents[0].mock.bubbles = ['one two three four five six seven eight nine'];
  const r = parseConfig(raw);
  expect(r.ok).toBe(false);
  if (!r.ok) expect(r.error).toMatch(/bubble/i);
});

it('rejects a split whose sizes do not match its children', () => {
  const raw = defaultRaw();
  const school = wsRaw(raw, 'school');
  school.layout = {
    type: 'split', id: 'root', dir: 'row', sizes: [50],
    children: [{ type: 'pane', id: 'chat', pane: 'chat' }, { type: 'pane', id: 'todo', pane: 'todo' }],
  };
  const r = parseConfig(raw);
  expect(r.ok).toBe(false);
  if (!r.ok) expect(r.error).toMatch(/sizes/i);
});

it('rejects duplicate pane ids within a workspace', () => {
  const raw = defaultRaw();
  const school = wsRaw(raw, 'school');
  school.layout = {
    type: 'split', id: 'root', dir: 'row', sizes: [50, 50],
    children: [{ type: 'pane', id: 'chat', pane: 'chat' }, { type: 'pane', id: 'chat', pane: 'todo' }],
  };
  const r = parseConfig(raw);
  expect(r.ok).toBe(false);
  if (!r.ok) expect(r.error).toMatch(/duplicate/i);
});

it('names the failing path in the error', () => {
  const raw = defaultRaw();
  wsRaw(raw, 'school').agents[0].mock.bubbles = ['one two three four five six seven eight nine'];
  const r = parseConfig(raw);
  expect(!r.ok && r.error).toContain('workspaces.school.agents.');
});
