import { fireEvent, render, screen } from '@testing-library/react';
import App from '../App';
import { useShellStore } from '../shell/store';

it('Ctrl+Alt tap returns home from a workspace', () => {
  useShellStore.getState().openWorkspace('school');
  render(<App />);
  fireEvent.keyDown(window, { key: 'Control', code: 'ControlLeft' });
  fireEvent.keyDown(window, { key: 'Alt', code: 'AltLeft' });
  fireEvent.keyUp(window, { key: 'Alt', code: 'AltLeft' });
  expect(useShellStore.getState().view.kind).toBe('home');
});

it('the real Win key (Meta) works too', () => {
  useShellStore.getState().openWorkspace('school');
  render(<App />);
  fireEvent.keyDown(window, { key: 'Control' });
  fireEvent.keyDown(window, { key: 'Meta' });
  fireEvent.keyUp(window, { key: 'Meta' });
  expect(useShellStore.getState().view.kind).toBe('home');
});

it('Ctrl+Alt+wheel raises volume and shows the HUD', () => {
  render(<App />);
  fireEvent.keyDown(window, { key: 'Control' });
  fireEvent.keyDown(window, { key: 'Alt' });
  fireEvent.wheel(window, { deltaY: -100 });
  expect(useShellStore.getState().volume).toBe(55);
  expect(screen.getByText('Volume 55')).toBeInTheDocument();
});

it('window blur mid-chord resets keys (Review Focus 2)', () => {
  useShellStore.getState().openWorkspace('school');
  render(<App />);
  fireEvent.keyDown(window, { key: 'Control' });
  fireEvent.keyDown(window, { key: 'Alt' });
  fireEvent.blur(window);
  fireEvent.keyUp(window, { key: 'Alt' });
  expect(useShellStore.getState().view.kind).toBe('workspace');
});

it('Alt+S toggles the music overlay flag', () => {
  render(<App />);
  fireEvent.keyDown(window, { key: 'Alt' });
  fireEvent.keyDown(window, { key: 's', code: 'KeyS' });
  expect(useShellStore.getState().musicVisible).toBe(true);
});
