import { BottomSheet } from './BottomSheet';
import { HIGHLIGHTER_COLORS, QUICK_INK_COLORS, hexToRgba } from '../utils/color';

interface PenSheetProps {
  open: boolean;
  mode: 'pen' | 'highlighter';
  color: string;
  size: number;
  opacity: number;
  onChangeColor: (color: string) => void;
  onChangeSize: (size: number) => void;
  onChangeOpacity: (opacity: number) => void;
  onClose: () => void;
}

export function PenSheet({
  open,
  mode,
  color,
  size,
  opacity,
  onChangeColor,
  onChangeSize,
  onChangeOpacity,
  onClose,
}: PenSheetProps) {
  const isHighlighter = mode === 'highlighter';
  const title = isHighlighter ? 'Highlighter Settings' : 'Pen Settings';
  const swatches = isHighlighter ? HIGHLIGHTER_COLORS : QUICK_INK_COLORS;
  const minSize = isHighlighter ? 10 : 1;
  const maxSize = isHighlighter ? 100 : 50;
  const presets = isHighlighter
    ? [
        { label: 'Narrow', size: 18 },
        { label: 'Chisel', size: 32 },
        { label: 'Broad', size: 54 },
      ]
    : [
        { label: 'Fine', size: 2 },
        { label: 'Medium', size: 5 },
        { label: 'Bold', size: 12 },
      ];

  const previewStrokeColor = hexToRgba(color, opacity);
  const previewStrokeWidth = Math.min(size, isHighlighter ? 42 : 28);

  return (
    <BottomSheet open={open} title={title} onClose={onClose}>
      <div className="flex flex-col gap-5">
        {/* Live stroke preview */}
        <div
          aria-label="Live stroke preview"
          className="flex h-[68px] items-center justify-center rounded-xl bg-white/[0.06] px-4"
        >
          <svg viewBox="0 0 260 48" className="h-12 w-full" aria-hidden="true">
            <path
              d="M 16 30 C 65 8, 105 44, 158 22 C 192 8, 220 34, 244 20"
              fill="none"
              stroke={previewStrokeColor}
              strokeWidth={previewStrokeWidth}
              strokeLinecap={isHighlighter ? 'butt' : 'round'}
              strokeLinejoin="round"
            />
          </svg>
        </div>

        {/* Quick color swatches + custom picker */}
        <div>
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-xs font-medium text-[#98a6b3]">Color</span>
            <span className="font-mono-tabular text-xs text-[#cbd5e1]">{color.toUpperCase()}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {swatches.map((hex) => {
              const active = color.toLowerCase() === hex.toLowerCase();
              return (
                <button
                  key={hex}
                  type="button"
                  onClick={() => onChangeColor(hex)}
                  aria-label={`Select color ${hex}`}
                  aria-pressed={active}
                  className={`h-9 w-9 rounded-full border-2 transition-transform active:scale-90 ${
                    active
                      ? 'scale-110 border-white ring-2 ring-[#00d2ff]/60'
                      : 'border-white/20 hover:scale-105'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              );
            })}
            <label
              title="Custom color"
              className="relative flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 text-xs font-medium text-white hover:bg-white/15"
            >
              <span
                className="h-4 w-4 rounded-full border border-white/40"
                style={{ backgroundColor: color }}
              />
              <span>Custom</span>
              <input
                type="color"
                aria-label="Custom brush color"
                value={color}
                onChange={(e) => onChangeColor(e.target.value)}
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              />
            </label>
          </div>
        </div>

        {/* Thickness presets + slider */}
        <div>
          <div className="mb-2.5 flex items-center justify-between">
            <label htmlFor={`${mode}-size-slider`} className="text-xs font-medium text-[#98a6b3]">
              Thickness
            </label>
            <span className="font-mono-tabular text-xs font-semibold text-white">{size}px</span>
          </div>
          <input
            id={`${mode}-size-slider`}
            type="range"
            min={minSize}
            max={maxSize}
            value={size}
            onChange={(e) => onChangeSize(parseInt(e.target.value, 10))}
            className="studio-slider w-full"
          />
          <div className="mt-3 grid grid-cols-3 gap-2">
            {presets.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => onChangeSize(p.size)}
                className={`min-h-[38px] rounded-xl text-xs font-medium transition-colors ${
                  size === p.size
                    ? 'bg-[#00d2ff]/20 text-[#00d2ff]'
                    : 'bg-white/[0.06] text-[#cbd5e1] hover:bg-white/12'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Opacity slider */}
        <div>
          <div className="mb-2.5 flex items-center justify-between">
            <label htmlFor={`${mode}-opacity-slider`} className="text-xs font-medium text-[#98a6b3]">
              Opacity
            </label>
            <span className="font-mono-tabular text-xs font-semibold text-white">
              {Math.round(opacity * 100)}%
            </span>
          </div>
          <input
            id={`${mode}-opacity-slider`}
            type="range"
            min={15}
            max={100}
            value={Math.round(opacity * 100)}
            onChange={(e) => onChangeOpacity(parseInt(e.target.value, 10) / 100)}
            className="studio-slider w-full"
          />
        </div>
      </div>
    </BottomSheet>
  );
}
