import { useEffect, useRef } from 'react';
import { useOverlayRegion } from '../host/regions';
import { useToastStore, type Toast } from './toastStore';
import './ui.css';

function ToastItem({ toast }: { toast: Toast }) {
  const dismiss = useToastStore((s) => s.dismiss);
  useEffect(() => {
    const t = setTimeout(() => dismiss(toast.id), 4000);
    return () => clearTimeout(t);
  }, [toast.id, dismiss]);
  return (
    <div className="toast" role="status" onClick={() => dismiss(toast.id)}>
      {toast.text}
    </div>
  );
}

export default function Toasts() {
  const toasts = useToastStore((s) => s.toasts);
  const box = useRef<HTMLDivElement>(null);
  useOverlayRegion(box, toasts.length > 0);
  return (
    <div ref={box} className="toasts" aria-live="polite">
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} />
      ))}
    </div>
  );
}
