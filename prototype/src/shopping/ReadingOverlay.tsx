import { useFreeze } from '../host/freeze';
import BlurOverlay from '../ui/BlurOverlay';
import LoadingDots from '../ui/LoadingDots';
import { useProductsStore } from './productsStore';

/** Blurs the Shopping workspace while its agent reads a tab sent to it. */
export default function ReadingOverlay() {
  const reading = useProductsStore((s) => s.reading);
  useFreeze(reading !== null, true);
  if (!reading) return null;
  return (
    <BlurOverlay>
      <LoadingDots text={`Shopping agent is reading ${reading}…`} />
    </BlurOverlay>
  );
}
