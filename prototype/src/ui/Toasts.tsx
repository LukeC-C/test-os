import { useEffect, useRef } from 'react';
import { useOverlayRegion } from '../host/regions';
import { useToastStore, type Toast } from './toastStore';
import './ui.css';

function ToastItem({ toast }: { toast: Toast }) {
  const dismiss = useToastStore((s) => s.dismiss);
  // One with a button stays long enough to reach it.
  const ms = toast.action ? 8000 : 4000;
  useEffect(() => {
    const t = setTimeout(() => dismiss(toast.id), ms);
    return () => clearTimeout(t);
  }, [toast.id, dismiss, ms]);
  return (
    <div className="toast" role="status" onClick={() => dismiss(toast.id)}>
      {toast.text}
      {toast.action && (
        <button
          className="toast__action"
          onClick={(e) => {
            e.stopPropagation();
            toast.action!.run();
            dismiss(toast.id);
          }}
        >
          {toast.action.label}
        </button>
      )}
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
