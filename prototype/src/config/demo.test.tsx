import { act, render, screen } from '@testing-library/react';
import App from '../App';
import { useAgentStore } from '../agents/agentStore';
import { useCalendarStore } from '../calendar/calendarStore';
import { useIdeasStore } from '../ideas/ideasStore';
import MusicOverlay from '../music/MusicOverlay';
import NotesPane from '../panes/NotesPane';
import { useNotesStore } from '../school/notesStore';
import { useTodoStore } from '../school/todoStore';
import { useShellStore } from '../shell/store';
import { useProductsStore } from '../shopping/productsStore';
import { fakeBridge } from '../test/fakeBridge';
import { getConfig } from './configStore';
import { clearSeedsOnce } from './demo';
import { startConfig } from './load';

const openSchool = () => {
  useShellStore.setState({ prereqPassed: ['school'] });
  useShellStore.getState().openWorkspace('school');
};

let stop: (() => void) | null = null;
afterEach(() => {
  stop?.();
  stop = null;
  vi.useRealTimers();
});

describe('demo off (a shell host with no local.json)', () => {
  beforeEach(() => {
    stop = startConfig(fakeBridge());
  });

  it('takes demo off and Meta as Super from the shell defaults', () => {
    expect(getConfig().system.demo).toBe(false);
    expect(getConfig().system.superKey).toBe('Meta');
  });

  it('does not start the mock runtime', () => {
    vi.useFakeTimers();
    openSchool();
    render(<App />);
    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(document.querySelector('.agent__bubble')).toBeNull();
    expect(useAgentStore.getState().chats).toEqual({});
  });

  it('the agent bar says agents are offline', () => {
    openSchool();
    render(<App />);
    expect(screen.getByText('Agents are offline until step 4')).toBeInTheDocument();
  });

  it('the notes pane lists no classes until agents are live', () => {
    render(<NotesPane workspaceId="school" paneId="notes" />);
    expect(screen.getByText('Classes appear once agents are live (step 4)')).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('the music overlay carries a sample tag', () => {
    render(<MusicOverlay />);
    expect(screen.getByText('sample')).toHaveClass('sample-tag');
  });

  it('clearSeedsOnce empties the seeds once and keeps what the user adds after', () => {
    const seeded = useTodoStore.getState().items;
    expect(seeded.length).toBeGreaterThan(0);
    clearSeedsOnce();
    expect(useTodoStore.getState().items).toEqual([]);
    expect(useIdeasStore.getState().ideas).toEqual([]);
    expect(useProductsStore.getState().items).toEqual([]);
    expect(useNotesStore.getState().byClass).toEqual({});
    expect(useCalendarStore.getState().events).toEqual([]);

    const mine = { ...seeded[0], id: 'mine', title: 'My own todo' };
    useTodoStore.setState({ items: [mine] });
    clearSeedsOnce(); // the next boot
    expect(useTodoStore.getState().items).toEqual([mine]);
  });

  it('an invalid local.json from the shell keeps the last good config and toasts', () => {
    const bridge = fakeBridge();
    stop?.();
    stop = startConfig(bridge);
    render(<App />);
    act(() => bridge.emit.config(null, 'local.json: Unexpected end of JSON input'));
    expect(screen.getByText(/Config error, keeping the last good config/)).toBeInTheDocument();
    expect(getConfig().system.demo).toBe(false);
  });

  it('a later valid local.json is applied', () => {
    const bridge = fakeBridge();
    stop?.();
    stop = startConfig(bridge);
    act(() => bridge.emit.config({ system: { demo: true } }));
    expect(getConfig().system.demo).toBe(true);
  });

  it('a local.json that fails the schema keeps the last good config', () => {
    const bridge = fakeBridge();
    stop?.();
    stop = startConfig(bridge);
    act(() => bridge.emit.config({ system: { uiScale: 99 } }));
    expect(getConfig().system.uiScale).toBe(1);
    expect(getConfig().system.demo).toBe(false);
  });
});

it('an error from config.initial is reported', () => {
  stop = startConfig(fakeBridge({ error: 'local.json: Unexpected token' }));
  render(<App />);
  expect(screen.getByText(/Config error, keeping the last good config: local.json/)).toBeInTheDocument();
});

describe('demo on (no host: the default config)', () => {
  it('the mock runtime runs and nothing is offline', () => {
    vi.useFakeTimers();
    openSchool();
    render(<App />);
    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(Object.keys(useAgentStore.getState().chats).length).toBeGreaterThan(0);
    expect(screen.queryByText('Agents are offline until step 4')).toBeNull();
  });

  it('no sample tag and no clearing', () => {
    render(<MusicOverlay />);
    expect(screen.queryByText('sample')).toBeNull();
    clearSeedsOnce();
    expect(useTodoStore.getState().items.length).toBeGreaterThan(0);
  });
});
