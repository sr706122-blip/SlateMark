import { ArrowDownToLine, ArrowUpToLine, Copy, Trash2 } from 'lucide-react';
import type { SelectionInfo } from '../types/board';
import { QUICK_INK_COLORS } from '../utils/color';

interface SelectionBarProps {
  selection: SelectionInfo;
  onDuplicate: () => void;
  onBringForward: () => void;
  onSendBackward: () => void;
  onDelete: () => void;
  onChangeColor: (color: string) => void;
}

export function SelectionBar({
  selection,
  onDuplicate,
  onBringForward,
  onSendBackward,
  onDelete,
  onChangeColor,
}: SelectionBarProps) {
  if (selection.count === 0) return null;

  const canRecolor = selection.kind !== 'image';

  return (
    <div
      role="toolbar"
      aria-label="Selected item actions"
      className="animate-sheet-in fixed bottom-[82px] left-1/2 z-45 flex max-w-[calc(100vw-20px)] -translate-x-1/2 items-center gap-0.5 rounded-2xl border border-white/15 bg-[#1a2229]/95 px-2 py-1.5 text-[#f3f6f9] shadow-xl shadow-black/35 backdrop-blur-xl sm:bottom-[92px] sm:gap-1"
    >
      {canRecolor && (
        <div className="flex items-center gap-1 pr-1.5 border-r border-white/15">
          {QUICK_INK_COLORS.slice(0, 5).map((hex, idx) => {
            const isSelected = selection.color.toLowerCase() === hex.toLowerCase();
            return (
              <button
                key={hex}
                type="button"
                onClick={() => onChangeColor(hex)}
                aria-label={`Set color ${hex}`}
                className={`h-7 w-7 shrink-0 rounded-full border-2 transition-transform active:scale-90 ${
                  idx >= 3 ? 'hidden sm:block' : ''
                } ${isSelected ? 'border-white scale-105' : 'border-white/25'}`}
                style={{ backgroundColor: hex }}
              />
            );
          })}
          <label
            title="Custom color"
            className="relative flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-white/40 bg-[conic-gradient(#ff4757,#f1c40f,#10b981,#00d2ff,#8b5cf6,#ff4757)] transition-transform active:scale-90"
          >
            <span className="h-3 w-3 rounded-full border border-white/80 bg-[#1a2229]" aria-hidden="true" />
            <input
              type="color"
              aria-label="Custom item color"
              value={selection.color.startsWith('#') ? selection.color : '#00d2ff'}
              onChange={(e) => onChangeColor(e.target.value)}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </label>
        </div>
      )}

      <button
        type="button"
        onClick={onDuplicate}
        aria-label="Duplicate selected"
        title="Duplicate"
        className="flex min-h-[38px] min-w-[38px] shrink-0 items-center justify-center rounded-xl transition-colors hover:bg-white/10 active:scale-95 sm:min-h-[40px] sm:min-w-[40px]"
      >
        <Copy className="h-[17px] w-[17px]" strokeWidth={2} />
      </button>

      <button
        type="button"
        onClick={onBringForward}
        aria-label="Bring forward"
        title="Bring Forward"
        className="flex min-h-[38px] min-w-[38px] shrink-0 items-center justify-center rounded-xl transition-colors hover:bg-white/10 active:scale-95 sm:min-h-[40px] sm:min-w-[40px]"
      >
        <ArrowUpToLine className="h-[17px] w-[17px]" strokeWidth={2} />
      </button>

      <button
        type="button"
        onClick={onSendBackward}
        aria-label="Send backward"
        title="Send Backward"
        className="flex min-h-[38px] min-w-[38px] shrink-0 items-center justify-center rounded-xl transition-colors hover:bg-white/10 active:scale-95 sm:min-h-[40px] sm:min-w-[40px]"
      >
        <ArrowDownToLine className="h-[17px] w-[17px]" strokeWidth={2} />
      </button>

      <div className="mx-0.5 h-5 w-px bg-white/15 shrink-0" aria-hidden="true" />

      <button
        type="button"
        onClick={onDelete}
        aria-label="Delete selected"
        title="Delete"
        className="flex min-h-[38px] min-w-[38px] shrink-0 items-center justify-center rounded-xl text-[#ff6b78] transition-colors hover:bg-[#ff4757]/20 active:scale-95 sm:min-h-[40px] sm:min-w-[40px]"
      >
        <Trash2 className="h-[17px] w-[17px]" strokeWidth={2} />
      </button>
    </div>
  );
}
