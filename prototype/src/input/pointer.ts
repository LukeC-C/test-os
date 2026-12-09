/** Last known pointer position, read by the dial when it opens. */
export const lastPointer = {
  x: typeof window === 'undefined' ? 0 : window.innerWidth / 2,
  y: typeof window === 'undefined' ? 0 : window.innerHeight / 2,
};

export function trackPointer(): () => void {
  const onMove = (e: MouseEvent) => {
    lastPointer.x = e.clientX;
    lastPointer.y = e.clientY;
  };
  window.addEventListener('mousemove', onMove, { capture: true });
  return () => window.removeEventListener('mousemove', onMove, { capture: true });
}
