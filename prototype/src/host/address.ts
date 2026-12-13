/**
 * What the address bar loads for typed text: a URL with a scheme as typed, something with a dot (and no
 * spaces) over https, anything else as a search.
 */
export function toUrl(text: string): string {
  const t = text.trim();
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(t) || /^about:/i.test(t)) return t;
  if (!/\s/.test(t) && (t.includes('.') || /^localhost(:\d+)?(\/|$)/i.test(t))) return `https://${t}`;
  return `https://duckduckgo.com/?q=${encodeURIComponent(t)}`;
}
