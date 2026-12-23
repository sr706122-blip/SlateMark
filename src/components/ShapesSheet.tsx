import { BottomSheet } from './BottomSheet';
import type { ShapeSettings, ShapeType } from '../types/board';
import { QUICK_INK_COLORS } from '../utils/color';
import { SHAPE_DESCRIPTORS, SHAPE_FILL_PATHS, SHAPE_PATHS } from '../utils/shapes';

interface ShapesSheetProps {
  open: boolean;
  settings: ShapeSettings;
  onChange: (patch: Partial<ShapeSettings>) => void;
  onInsert: (overrideType?: ShapeType) => void;
  onClose: () => void;
}

function ShapePreviewIcon({ type, stroke, fill }: { type: ShapeType; stroke: string; fill: string }) {
  const effectiveFill = fill === 'transparent' ? 'none' : fill;
  return (
    <svg viewBox="0 0 110 110" className="h-9 w-9" aria-hidden="true">
      {type === 'rect' && (
        <rect x="14" y="20" width="82" height="70" rx="5" fill={effectiveFill} stroke={stroke} strokeWidth="7" />
      )}
      {type === 'circle' && (
        <circle cx="55" cy="55" r="39" fill={effectiveFill} stroke={stroke} strokeWidth="7" />
      )}
      {type === 'oval' && (
        <ellipse cx="55" cy="55" rx="44" ry="29" fill={effectiveFill} stroke={stroke} strokeWidth="7" />
      )}
      {type === 'triangle' && (
        <polygon points="55,14 96,92 14,92" fill={effectiveFill} stroke={stroke} strokeWidth="7" strokeLinejoin="round" />
      )}
      {type === 'line' && (
        <line x1="14" y1="82" x2="96" y2="28" stroke={stroke} strokeWidth="8" strokeLinecap="round" />
      )}
      {type === 'cube' && (
        <g transform="translate(7, 7)">
          {effectiveFill !== 'none' && <path d={SHAPE_FILL_PATHS.cube} fill={effectiveFill} stroke="none" />}
          <path
            d={SHAPE_PATHS.cube}
            fill="none"
            stroke={stroke}
            strokeWidth="6.5"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </g>
      )}
      {type === 'cylinder' && (
        <g transform="translate(19, 3)">
          {effectiveFill !== 'none' && <path d={SHAPE_FILL_PATHS.cylinder} fill={effectiveFill} stroke="none" />}
          <path
            d={SHAPE_PATHS.cylinder}
            fill="none"
            stroke={stroke}
            strokeWidth="6.5"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </g>
      )}
      {type === 'cone' && (
        <g transform="translate(17, 5)">
          {effectiveFill !== 'none' && <path d={SHAPE_FILL_PATHS.cone} fill={effectiveFill} stroke="none" />}
          <path
            d={SHAPE_PATHS.cone}
            fill="none"
            stroke={stroke}
            strokeWidth="6.5"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </g>
      )}
    </svg>
  );
}

export function ShapesSheet({ open, settings, onChange, onInsert, onClose }: ShapesSheetProps) {
  const previewFill = settings.enableFill ? settings.fillColor : 'transparent';

  return (
    <BottomSheet open={open} title="Shapes" onClose={onClose}>
      <div className="flex flex-col gap-5">
        {/* 2D & 3D Shape Grid */}
        <div className="grid grid-cols-4 gap-2">
          {SHAPE_DESCRIPTORS.map((shape) => {
            const active = settings.type === shape.type;
            return (
              <button
                key={shape.type}
                type="button"
                onClick={() => onChange({ type: shape.type })}
                aria-label={shape.is3D ? `${shape.label} 3D shape` : `${shape.label} shape`}
                aria-pressed={active}
                className={`flex min-h-[72px] flex-col items-center justify-center gap-1 rounded-xl border transition-all active:scale-95 ${
                  active
                    ? 'border-[#00d2ff]/70 bg-[#00d2ff]/14 text-white'
                    : 'border-white/10 bg-white/[0.04] text-[#cbd5e1] hover:bg-white/10'
                }`}
              >
                <ShapePreviewIcon
                  type={shape.type}
                  stroke={active ? settings.strokeColor : '#cbd5e1'}
                  fill={active ? previewFill : 'transparent'}
                />
                <span className="text-[11px] font-medium leading-none whitespace-nowrap">
                  {shape.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Border Color */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-medium text-[#98a6b3]">Border Color</span>
            <span className="font-mono-tabular text-xs text-[#cbd5e1]">
              {settings.strokeColor.toUpperCase()}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {QUICK_INK_COLORS.slice(0, 6).map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => onChange({ strokeColor: hex })}
                aria-label={`Shape border ${hex}`}
                className={`h-8 w-8 rounded-full border-2 transition-transform active:scale-90 ${
                  settings.strokeColor.toLowerCase() === hex.toLowerCase()
                    ? 'scale-110 border-white'
                    : 'border-white/20'
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
            <label
              title="Custom border color"
              className="relative flex h-8 w-8 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-white/40 bg-[conic-gradient(#ff4757,#f1c40f,#10b981,#00d2ff,#8b5cf6,#ff4757)] transition-transform active:scale-90"
            >
              <span className="h-3.5 w-3.5 rounded-full border border-white/80 bg-[#1a2229]" aria-hidden="true" />
              <input
                type="color"
                aria-label="Custom border color"
                value={settings.strokeColor}
                onChange={(e) => onChange({ strokeColor: e.target.value })}
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              />
            </label>
          </div>
        </div>

        {/* Border Thickness */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="shape-thickness-slider" className="text-xs font-medium text-[#98a6b3]">
              Border Thickness
            </label>
            <span className="font-mono-tabular text-xs font-semibold text-white">
              {settings.strokeWidth}px
            </span>
          </div>
          <input
            id="shape-thickness-slider"
            type="range"
            min={1}
            max={30}
            value={settings.strokeWidth}
            onChange={(e) => onChange({ strokeWidth: parseInt(e.target.value, 10) })}
            className="studio-slider w-full"
          />
        </div>

        {/* Enable Fill & Fill Color */}
        <div className="flex flex-col gap-3 rounded-xl bg-white/[0.04] p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#e2e8f0]">Fill Shape</span>
            <button
              type="button"
              role="switch"
              aria-checked={settings.enableFill}
              aria-label="Enable fill"
              onClick={() => onChange({ enableFill: !settings.enableFill })}
              className={`relative h-7 w-12 rounded-full transition-colors ${
                settings.enableFill ? 'bg-[#00d2ff]' : 'bg-white/20'
              }`}
            >
              <span
                className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                  settings.enableFill ? 'left-6' : 'left-1'
                }`}
              />
            </button>
          </div>

          {settings.enableFill && (
            <div className="flex items-center gap-2">
              {['#1abc9c', '#00d2ff', '#f1c40f', '#ff4757', '#8b5cf6'].map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => onChange({ fillColor: hex })}
                  aria-label={`Fill color ${hex}`}
                  className={`h-8 w-8 rounded-full border-2 transition-transform active:scale-90 ${
                    settings.fillColor.toLowerCase() === hex.toLowerCase()
                      ? 'scale-110 border-white'
                      : 'border-white/20'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
              <label className="relative ml-auto flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-2.5 text-xs text-white">
                <span
                  className="h-3.5 w-3.5 rounded-full border border-white/40"
                  style={{ backgroundColor: settings.fillColor }}
                />
                <span>Custom</span>
                <input
                  type="color"
                  aria-label="Custom fill color"
                  value={settings.fillColor}
                  onChange={(e) => onChange({ fillColor: e.target.value })}
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                />
              </label>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => onInsert()}
          className="flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#00d2ff] text-sm font-semibold text-[#0b1318] transition-all hover:brightness-105 active:scale-[0.98]"
        >
          Insert Shape
        </button>
      </div>
    </BottomSheet>
  );
}
