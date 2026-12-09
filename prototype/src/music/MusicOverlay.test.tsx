import { fireEvent, render, screen } from '@testing-library/react';
import App from '../App';
import { useAgentStore } from '../agents/agentStore';
import { library } from '../mock/library';
import { useShellStore } from '../shell/store';
import { useMusicStore } from './musicStore';

it('Alt+S toggles the overlay', () => {
  render(<App />);
  expect(screen.getByTestId('music-overlay')).toHaveAttribute('data-visible', 'false');
  fireEvent.keyDown(window, { key: 'Alt' });
  fireEvent.keyDown(window, { key: 's', code: 'KeyS' });
  expect(screen.getByTestId('music-overlay')).toHaveAttribute('data-visible', 'true');
});

it('wheel on the cover cycles shuffle; middle click opens the grid with the most played first', () => {
  useMusicStore.setState({ playCounts: { [library[5].id]: 9 } });
  useShellStore.setState({ musicVisible: true });
  render(<App />);
  fireEvent.wheel(screen.getByLabelText('Cover'), { deltaY: 100 });
  expect(useMusicStore.getState().shuffle).toBe('shuffle');
  fireEvent(screen.getByLabelText('Cover'), new MouseEvent('auxclick', { bubbles: true, button: 1 }));
  expect(screen.getAllByTestId('grid-item')[0]).toHaveTextContent(library[5].name);
});

it('picking from the grid plays it and counts the play', () => {
  useShellStore.setState({ musicVisible: true });
  render(<App />);
  fireEvent(screen.getByLabelText('Cover'), new MouseEvent('auxclick', { bubbles: true, button: 1 }));
  fireEvent.click(screen.getByRole('button', { name: library[3].name }));
  expect(useMusicStore.getState()).toMatchObject({ currentId: library[3].id, playing: true, trackIndex: 0 });
  expect(useMusicStore.getState().playCounts[library[3].id]).toBe(1);
  expect(screen.queryAllByTestId('grid-item')).toHaveLength(0);
});

it('Alt+P and Alt+] control playback', () => {
  render(<App />);
  fireEvent.keyDown(window, { key: 'Alt' });
  fireEvent.keyDown(window, { key: 'p', code: 'KeyP' });
  expect(useMusicStore.getState().playing).toBe(true);
  fireEvent.keyDown(window, { key: ']', code: 'BracketRight' });
  expect(useMusicStore.getState().trackIndex).toBe(1);
  fireEvent.keyDown(window, { key: '[', code: 'BracketLeft' });
  expect(useMusicStore.getState().trackIndex).toBe(0);
});

it('raises the home notification stack while visible', () => {
  useShellStore.setState({ musicVisible: true });
  useAgentStore.getState().notify({ id: 'n', workspaceId: 'school', agentId: 'calculus', text: 'hi', at: 1 });
  render(<App />);
  expect(screen.getByLabelText('Notifications')).toHaveAttribute('data-raised', 'true');
});
