import { formatShortcut } from './labels';

it('formats with the configured super key', () => {
  expect(formatShortcut(['Ctrl', 'Super', 'L'], 'Alt')).toBe('Ctrl+Alt+L');
  expect(formatShortcut(['Ctrl', 'Super', 'L'], 'Meta')).toBe('Ctrl+Win+L');
});
