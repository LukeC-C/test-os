/**
 * Stands in for the shell's floating windows (the overlay, the launcher) in tests: window.open returns an
 * iframe's window per window name, so each document is real (it has a window for getByRole and jest-dom).
 */
export function installFakeOverlay(): { doc: Document; docOf(name: string): Document; dispose(): void } {
  const fakes = new Map<string, { document: Document; closed: boolean; close(): void; frame: HTMLIFrameElement }>();
  const fakeFor = (name: string) => {
    let f = fakes.get(name);
    if (!f) {
      const frame = document.createElement('iframe');
      document.body.appendChild(frame);
      const w = frame.contentWindow as Window & typeof globalThis;
      f = { document: w.document, closed: false, close() {}, frame };
      fakes.set(name, f);
    }
    return f;
  };
  vi.spyOn(window, 'open').mockImplementation((_url, name) => fakeFor(String(name ?? '')) as unknown as Window);
  return {
    get doc() {
      return fakeFor('wos-overlay').document;
    },
    docOf: (name) => fakeFor(name).document,
    dispose() {
      for (const f of fakes.values()) {
        f.closed = true; // the next test opens fresh windows
        f.frame.remove();
      }
    },
  };
}
