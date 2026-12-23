import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { X } from 'lucide-react';

interface BottomSheetProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  align?: 'bottom-center' | 'top-right';
}

export function BottomSheet({
  open,
  title,
  onClose,
  children,
  align = 'bottom-center',
}: BottomSheetProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const desktopPosition =
    align === 'top-right'
      ? 'sm:bottom-auto sm:left-auto sm:right-3 sm:top-[64px] sm:w-[320px] sm:rounded-2xl sm:-translate-x-0'
      : 'sm:bottom-[88px] sm:left-1/2 sm:right-auto sm:w-[360px] sm:-translate-x-1/2 sm:rounded-2xl';

  return (
    <div className="fixed inset-0 z-50">
      {/* Subtle tap-outside backdrop */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="animate-fade-in absolute inset-0 bg-black/25 sm:bg-transparent"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={{ paddingBottom: 'max(22px, env(safe-area-inset-bottom, 22px))' }}
        className={`animate-sheet-in absolute bottom-0 left-0 right-0 max-h-[82vh] overflow-y-auto rounded-t-3xl border border-white/15 bg-[#1a2229]/97 px-5 pt-2 text-[#f3f6f9] shadow-2xl shadow-black/50 backdrop-blur-xl ${desktopPosition}`}
      >
        {/* Mobile grab handle affordance */}
        <div className="mx-auto mb-3 mt-1 h-1.5 w-10 rounded-full bg-white/20 sm:hidden" aria-hidden="true" />

        <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3 sm:pt-2">
          <h2 className="font-display text-sm font-semibold tracking-tight text-white">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${title}`}
            className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-xl text-[#98a6b3] transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-[18px] w-[18px]" strokeWidth={2} />
          </button>
        </div>

        {children}
      </div>
    </div>
  );
}
