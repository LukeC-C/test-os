/** Renders a shortcut for display; 'Super' becomes the configured key's name. */
export function formatShortcut(parts: string[], superKey: 'Alt' | 'Meta'): string {
  return parts.map((p) => (p === 'Super' ? (superKey === 'Meta' ? 'Win' : 'Alt') : p)).join('+');
}
