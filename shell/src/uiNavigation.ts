// The shell UI's page may only reload itself (design §6.3): a link or file dropped on it must not replace it.
// Scheme and host are compared, not origin: app:// and file:// both have the opaque origin "null".
export function uiMayNavigate(url: string, uiUrl: string): boolean {
  try {
    const to = new URL(url);
    const ui = new URL(uiUrl);
    return to.protocol === ui.protocol && to.host === ui.host && to.host !== '';
  } catch {
    return false;
  }
}
