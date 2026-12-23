import type { ToastState } from '../types/board';

interface ToastProps {
  toast: ToastState | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="animate-sheet-in fixed top-[64px] left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-xl border border-white/15 bg-[#1a2229]/96 px-3.5 py-2 text-xs font-medium text-[#f3f6f9] shadow-xl shadow-black/35 backdrop-blur-xl whitespace-nowrap"
    >
      <span>{toast.message}</span>
      {toast.actionLabel && toast.onAction && (
        <button
          type="button"
          onClick={() => {
            toast.onAction?.();
            onDismiss();
          }}
          className="rounded-lg bg-[#00d2ff]/20 px-2.5 py-1 text-xs font-semibold text-[#00d2ff] transition-colors hover:bg-[#00d2ff]/30"
        >
          {toast.actionLabel}
        </button>
      )}
    </div>
  );
}
