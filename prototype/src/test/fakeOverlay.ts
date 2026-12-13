/**
 * Stands in for the shell's overlay window in tests: window.open returns an iframe's window, so the
 * overlay document is real (it has a window for getByRole and jest-dom).
 */
export function installFakeOverlay(): { doc: Document; dispose(): void } {
  const frame = document.createElement('iframe');
  document.body.appendChild(frame);
  const w = frame.contentWindow as Window & typeof globalThis;
  const fake = { document: w.document, closed: false, close() {} };
  vi.spyOn(window, 'open').mockReturnValue(fake as unknown as Window);
  return {
    doc: w.document,
    dispose() {
      fake.closed = true; // the next test opens a fresh overlay
      frame.remove();
    },
  };
}
