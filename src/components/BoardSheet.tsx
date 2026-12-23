import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { Download, Trash2, ZoomIn, ZoomOut } from 'lucide-react';
import { BottomSheet } from './BottomSheet';
import type { BackdropType } from '../types/board';

interface BoardSheetProps {
  open: boolean;
  backdrop: BackdropType;
  hasBgImage: boolean;
  zoom: number;
  objectCount: number;
  onChangeBackdrop: (backdrop: BackdropType) => void;
  onRemoveBgImage: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  onExportPng: (includeBackdrop: boolean) => void;
  onClearBoard: () => void;
  onClose: () => void;
}

const BACKDROP_OPTIONS: {
  id: BackdropType;
  label: string;
  previewClass: string;
  previewStyle?: CSSProperties;
}[] = [
  {
    id: 'dots',
    label: 'Dots',
    previewClass: 'backdrop-dots',
    previewStyle: {
      backgroundImage: 'radial-gradient(rgba(15,23,42,0.32) 1.25px, transparent 1.25px)',
      backgroundSize: '10px 10px',
    },
  },
  { id: 'paper', label: 'Paper', previewClass: 'backdrop-paper' },
  {
    id: 'grid',
    label: 'Grid',
    previewClass: 'backdrop-grid',
    previewStyle: {
      backgroundSize: '11px 11px',
      backgroundImage:
        'linear-gradient(to right, rgba(15,23,42,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(15,23,42,0.16) 1px, transparent 1px)',
    },
  },
  {
    id: 'lined',
    label: 'Lined',
    previewClass: 'backdrop-lined',
    previewStyle: {
      backgroundSize: '100% 9px',
      backgroundImage: 'linear-gradient(to bottom, rgba(59,130,246,0.34) 1px, transparent 1px)',
    },
  },
  {
    id: 'dark',
    label: 'Slate',
    previewClass: 'backdrop-dark',
    previewStyle: {
      backgroundImage: 'radial-gradient(rgba(255,255,255,0.22) 1.1px, transparent 1.1px)',
      backgroundSize: '10px 10px',
    },
  },
  {
    id: 'transparent',
    label: 'Overlay',
    previewClass: 'backdrop-transparent',
    previewStyle: { backgroundSize: '12px 12px', backgroundPosition: '0 0, 0 6px, 6px -6px, -6px 0' },
  },
];

export function BoardSheet({
  open,
  backdrop,
  hasBgImage,
  zoom,
  objectCount,
  onChangeBackdrop,
  onRemoveBgImage,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  onExportPng,
  onClearBoard,
  onClose,
}: BoardSheetProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    if (!open) setConfirmClear(false);
  }, [open]);

  const includeBackdropDefault = backdrop !== 'transparent';

  return (
    <BottomSheet open={open} title="Board & Export" align="top-right" onClose={onClose}>
      <div className="flex flex-col gap-5">
        {/* Backdrop presets */}
        <div>
          <span className="mb-2.5 block text-xs font-medium text-[#98a6b3]">Canvas Surface</span>
          <div className="grid grid-cols-3 gap-2">
            {BACKDROP_OPTIONS.map((opt) => {
              const active = backdrop === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeBackdrop(opt.id)}
                  aria-pressed={active}
                  className={`flex flex-col items-center gap-1.5 rounded-xl border p-1.5 transition-all active:scale-95 ${
                    active
                      ? 'border-[#00d2ff] bg-[#00d2ff]/12'
                      : 'border-white/10 bg-white/[0.03] hover:border-white/25'
                  }`}
                >
                  <div
                    className={`h-9 w-full rounded-lg border border-black/15 ${opt.previewClass}`}
                    style={opt.previewStyle}
                    aria-hidden="true"
                  />
                  <span className="text-[11px] font-medium text-[#e2e8f0]">{opt.label}</span>
                </button>
              );
            })}
          </div>
          {hasBgImage && (
            <button
              type="button"
              onClick={onRemoveBgImage}
              className="mt-2.5 min-h-[38px] w-full rounded-xl border border-white/15 bg-white/[0.05] text-xs font-medium text-[#cbd5e1] transition-colors hover:bg-white/10"
            >
              Remove Background Content
            </button>
          )}
        </div>

        {/* Zoom controls */}
        <div>
          <span className="mb-2 block text-xs font-medium text-[#98a6b3]">Zoom</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onZoomOut}
              aria-label="Zoom out"
              className="flex min-h-[42px] min-w-[44px] items-center justify-center rounded-xl bg-white/[0.07] text-white transition-colors hover:bg-white/14"
            >
              <ZoomOut className="h-[18px] w-[18px]" />
            </button>
            <button
              type="button"
              onClick={onResetZoom}
              className="font-mono-tabular flex min-h-[42px] flex-1 items-center justify-center rounded-xl bg-white/[0.07] text-xs font-semibold text-white transition-colors hover:bg-white/14"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={onZoomIn}
              aria-label="Zoom in"
              className="flex min-h-[42px] min-w-[44px] items-center justify-center rounded-xl bg-white/[0.07] text-white transition-colors hover:bg-white/14"
            >
              <ZoomIn className="h-[18px] w-[18px]" />
            </button>
          </div>
        </div>

        {/* Export actions */}
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => onExportPng(includeBackdropDefault)}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#00d2ff] text-sm font-semibold text-[#0b1318] transition-all hover:brightness-105 active:scale-[0.98]"
          >
            <Download className="h-4 w-4" strokeWidth={2.2} />
            <span>{includeBackdropDefault ? 'Export PNG' : 'Export Transparent PNG'}</span>
          </button>

          {includeBackdropDefault && (
            <button
              type="button"
              onClick={() => onExportPng(false)}
              className="min-h-[40px] w-full rounded-xl bg-white/[0.07] text-xs font-medium text-[#cbd5e1] transition-colors hover:bg-white/12"
            >
              Export Ink Only (Transparent)
            </button>
          )}
        </div>

        {/* Clear Board with safe 2-step confirmation */}
        <div className="border-t border-white/10 pt-3">
          {!confirmClear ? (
            <button
              type="button"
              disabled={objectCount === 0 && !hasBgImage}
              onClick={() => setConfirmClear(true)}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#ff4757]/12 text-xs font-semibold text-[#ff6b78] transition-colors hover:bg-[#ff4757]/20 disabled:opacity-35 disabled:hover:bg-[#ff4757]/12"
            >
              <Trash2 className="h-4 w-4" />
              <span>Clear Board ({objectCount} {objectCount === 1 ? 'item' : 'items'})</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="min-h-[44px] flex-1 rounded-xl bg-white/10 text-xs font-medium text-white hover:bg-white/15"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearBoard();
                  setConfirmClear(false);
                  onClose();
                }}
                className="min-h-[44px] flex-1 rounded-xl bg-[#ff4757] text-xs font-semibold text-white hover:brightness-105"
              >
                Confirm Clear
              </button>
            </div>
          )}
        </div>
      </div>
    </BottomSheet>
  );
}
