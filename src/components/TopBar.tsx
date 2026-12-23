import { Minus, MoreHorizontal, Redo2, Undo2 } from 'lucide-react';

interface TopBarProps {
  canUndo: boolean;
  canRedo: boolean;
  zoom: number;
  isBoardSheetOpen: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onResetZoom: () => void;
  onToggleBoardSheet: () => void;
  onMinimize: () => void;
}

export function TopBar({
  canUndo,
  canRedo,
  zoom,
  isBoardSheetOpen,
  onUndo,
  onRedo,
  onResetZoom,
  onToggleBoardSheet,
  onMinimize,
}: TopBarProps) {
  const zoomPercent = Math.round(zoom * 100);

  return (
    <header
      className="pointer-events-none fixed top-0 left-0 right-0 z-40 flex items-center justify-between gap-2 px-3 pt-safe"
      style={{ paddingTop: 'max(10px, env(safe-area-inset-top, 10px))' }}
    >
      {/* Left: Brand wordmark + History cluster */}
      <div className="pointer-events-auto flex items-center gap-1 rounded-2xl border border-white/15 bg-[#1a2229]/92 px-1.5 py-1 text-[#f3f6f9] shadow-lg shadow-black/25 backdrop-blur-xl">
        <span className="font-display hidden pl-2.5 pr-1 text-sm font-semibold tracking-tight text-white sm:inline whitespace-nowrap shrink-0">
          SlateMark
        </span>
        <div className="hidden h-5 w-px bg-white/15 sm:block" aria-hidden="true" />
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          aria-label="Undo"
          title="Undo (Ctrl+Z)"
          className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[#00d2ff] disabled:opacity-35 disabled:hover:bg-transparent sm:min-h-[38px] sm:min-w-[38px]"
        >
          <Undo2 className="h-[18px] w-[18px]" strokeWidth={2} />
        </button>
        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          aria-label="Redo"
          title="Redo (Ctrl+Shift+Z)"
          className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[#00d2ff] disabled:opacity-35 disabled:hover:bg-transparent sm:min-h-[38px] sm:min-w-[38px]"
        >
          <Redo2 className="h-[18px] w-[18px]" strokeWidth={2} />
        </button>
      </div>

      {/* Right: Zoom reset + Board options + Minimize */}
      <div className="pointer-events-auto flex items-center gap-1 rounded-2xl border border-white/15 bg-[#1a2229]/92 px-1.5 py-1 text-[#f3f6f9] shadow-lg shadow-black/25 backdrop-blur-xl">
        <button
          type="button"
          onClick={onResetZoom}
          aria-label={`Reset zoom from ${zoomPercent}%`}
          title="Reset Zoom to 100%"
          className="font-mono-tabular flex min-h-[40px] items-center justify-center rounded-xl px-2.5 text-xs font-medium text-[#cbd5e1] transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-[#00d2ff] whitespace-nowrap shrink-0 sm:min-h-[38px]"
        >
          {zoomPercent}%
        </button>
        <div className="h-5 w-px bg-white/15" aria-hidden="true" />
        <button
          type="button"
          onClick={onToggleBoardSheet}
          aria-label="Board options"
          aria-expanded={isBoardSheetOpen}
          title="Board & Export"
          className={`flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl transition-colors focus-visible:outline-2 focus-visible:outline-[#00d2ff] sm:min-h-[38px] sm:min-w-[38px] ${
            isBoardSheetOpen
              ? 'bg-[#00d2ff]/20 text-[#00d2ff]'
              : 'text-[#f3f6f9] hover:bg-white/10'
          }`}
        >
          <MoreHorizontal className="h-[19px] w-[19px]" strokeWidth={2} />
        </button>
        <button
          type="button"
          onClick={onMinimize}
          aria-label="Minimize toolbar"
          title="Hide toolbar"
          className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-[#98a6b3] transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-[#00d2ff] sm:min-h-[38px] sm:min-w-[38px]"
        >
          <Minus className="h-[18px] w-[18px]" strokeWidth={2} />
        </button>
      </div>
    </header>
  );
}
