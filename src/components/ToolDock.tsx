import { useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import {
  Eraser,
  GripVertical,
  Highlighter,
  MousePointer2,
  MousePointerClick,
  PenTool,
  Plus,
  Shapes,
} from 'lucide-react';
import type { SheetType, ToolType } from '../types/board';

interface ToolDockProps {
  activeTool: ToolType;
  activeSheet: SheetType;
  penColor: string;
  highlighterColor: string;
  onSelectTool: (tool: ToolType) => void;
  onToggleSheet: (sheet: SheetType) => void;
}

export function ToolDock({
  activeTool,
  activeSheet,
  penColor,
  highlighterColor,
  onSelectTool,
  onToggleSheet,
}: ToolDockProps) {
  const dockRef = useRef<HTMLDivElement>(null);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number } | null>(null);
  const dragStateRef = useRef<{
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);

  const handleDragStart = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const current = dragOffset ?? { x: 0, y: 0 };
    dragStateRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      originX: current.x,
      originY: current.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleDragMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current || !dockRef.current) return;
    const dx = e.clientX - dragStateRef.current.startX;
    const dy = e.clientY - dragStateRef.current.startY;
    const maxOffsetX = Math.max(0, (window.innerWidth - dockRef.current.offsetWidth) / 2 - 8);
    const maxOffsetUp = Math.max(0, window.innerHeight - dockRef.current.offsetHeight - 76);
    const clampedX = Math.max(-maxOffsetX, Math.min(maxOffsetX, dragStateRef.current.originX + dx));
    const clampedY = Math.max(-maxOffsetUp, Math.min(6, dragStateRef.current.originY + dy));
    setDragOffset({ x: clampedX, y: clampedY });
  };

  const handleDragEnd = (e: ReactPointerEvent<HTMLDivElement>) => {
    dragStateRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const isActiveBtn = (tool: ToolType | SheetType) => {
    if (tool === 'shapes' || tool === 'add') return activeSheet === tool;
    if (tool === 'pen') return activeTool === 'pen';
    if (tool === 'highlighter') return activeTool === 'highlighter';
    return activeTool === tool && activeSheet === 'none';
  };

  const btnClass = (active: boolean) =>
    `relative flex min-h-[46px] min-w-[42px] flex-1 flex-col items-center justify-center rounded-xl transition-all duration-150 focus-visible:outline-2 focus-visible:outline-[#00d2ff] active:scale-[0.95] sm:min-h-[48px] sm:min-w-[54px] sm:flex-none ${
      active
        ? 'bg-[#00d2ff]/20 text-[#00d2ff]'
        : 'text-[#d6dde4] hover:bg-white/10 hover:text-white'
    }`;

  return (
    <nav
      aria-label="Floating drawing menu"
      className="pointer-events-none fixed bottom-0 left-0 right-0 z-45 flex justify-center px-2 sm:px-4"
      style={{ paddingBottom: 'max(10px, env(safe-area-inset-bottom, 10px))' }}
    >
      <div
        ref={dockRef}
        data-testid="floating-dock"
        style={
          dragOffset
            ? { transform: `translate3d(${dragOffset.x}px, ${dragOffset.y}px, 0)` }
            : undefined
        }
        className={`pointer-events-auto flex w-full max-w-[560px] items-center gap-0.5 rounded-2xl border bg-[#1a2229]/95 p-1 shadow-2xl shadow-black/45 backdrop-blur-xl sm:w-auto sm:gap-1 sm:p-1.5 ${
          activeTool === 'interact' ? 'border-[#00d2ff]/45' : 'border-white/15'
        }`}
      >
        {/* Touch-friendly drag handle visible on both mobile and desktop */}
        <div
          role="button"
          tabIndex={0}
          aria-label="Drag floating menu"
          onPointerDown={handleDragStart}
          onPointerMove={handleDragMove}
          onPointerUp={handleDragEnd}
          onPointerCancel={handleDragEnd}
          onDoubleClick={() => setDragOffset(null)}
          title="Drag menu (double-tap to reset)"
          className="flex h-[46px] w-6 shrink-0 cursor-grab touch-none items-center justify-center rounded-xl text-[#8d9baa] transition-colors hover:bg-white/10 hover:text-white active:cursor-grabbing sm:w-7"
        >
          <GripVertical className="h-4 w-4" />
        </div>

        <button
          type="button"
          onClick={() => {
            onSelectTool('select');
            onToggleSheet('none');
          }}
          aria-label="Select tool"
          aria-pressed={isActiveBtn('select')}
          title="Select & Move (V)"
          className={btnClass(isActiveBtn('select'))}
        >
          <MousePointer2 className="h-[18px] w-[18px]" strokeWidth={2} />
          <span className="mt-0.5 text-[9.5px] font-medium leading-none tracking-tight whitespace-nowrap sm:text-[10px]">
            Select
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (activeTool === 'interact') {
              onSelectTool('pen');
            } else {
              onSelectTool('interact');
            }
            onToggleSheet('none');
          }}
          aria-label="Interact with background"
          aria-pressed={isActiveBtn('interact')}
          title="Interact with background content (B)"
          className={btnClass(isActiveBtn('interact'))}
        >
          <MousePointerClick className="h-[18px] w-[18px]" strokeWidth={2} />
          <span className="mt-0.5 text-[9.5px] font-medium leading-none tracking-tight whitespace-nowrap sm:text-[10px]">
            Interact
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (activeTool === 'pen') {
              onToggleSheet(activeSheet === 'pen' ? 'none' : 'pen');
            } else {
              onSelectTool('pen');
              onToggleSheet('none');
            }
          }}
          aria-label="Pen tool"
          aria-pressed={isActiveBtn('pen')}
          aria-expanded={activeSheet === 'pen'}
          title="Pen — tap again for settings (P)"
          className={btnClass(isActiveBtn('pen'))}
        >
          <PenTool className="h-[18px] w-[18px]" strokeWidth={2} />
          <span className="mt-0.5 text-[9.5px] font-medium leading-none tracking-tight whitespace-nowrap sm:text-[10px]">
            Pen
          </span>
          <span
            aria-hidden="true"
            className="absolute top-1.5 right-1 h-2 w-2 rounded-full border border-[#1a2229] sm:right-1.5"
            style={{ backgroundColor: penColor }}
          />
        </button>

        <button
          type="button"
          onClick={() => {
            if (activeTool === 'highlighter') {
              onToggleSheet(activeSheet === 'highlighter' ? 'none' : 'highlighter');
            } else {
              onSelectTool('highlighter');
              onToggleSheet('none');
            }
          }}
          aria-label="Highlighter tool"
          aria-pressed={isActiveBtn('highlighter')}
          aria-expanded={activeSheet === 'highlighter'}
          title="Highlighter — tap again for settings"
          className={btnClass(isActiveBtn('highlighter'))}
        >
          <Highlighter className="h-[18px] w-[18px]" strokeWidth={2} />
          <span className="mt-0.5 text-[9.5px] font-medium leading-none tracking-tight whitespace-nowrap sm:text-[10px]">
            Marker
          </span>
          <span
            aria-hidden="true"
            className="absolute top-1.5 right-1 h-2 w-2 rounded-full border border-[#1a2229] sm:right-1.5"
            style={{ backgroundColor: highlighterColor }}
          />
        </button>

        <button
          type="button"
          onClick={() => {
            onSelectTool('eraser');
            onToggleSheet('none');
          }}
          aria-label="Eraser tool"
          aria-pressed={isActiveBtn('eraser')}
          title="Eraser — tap or swipe objects (E)"
          className={btnClass(isActiveBtn('eraser'))}
        >
          <Eraser className="h-[18px] w-[18px]" strokeWidth={2} />
          <span className="mt-0.5 text-[9.5px] font-medium leading-none tracking-tight whitespace-nowrap sm:text-[10px]">
            Eraser
          </span>
        </button>

        <div className="mx-0.5 h-6 w-px bg-white/15 shrink-0" aria-hidden="true" />

        <button
          type="button"
          onClick={() => onToggleSheet(activeSheet === 'shapes' ? 'none' : 'shapes')}
          aria-label="Shapes menu"
          aria-expanded={activeSheet === 'shapes'}
          title="Insert 2D & 3D Shapes"
          className={btnClass(isActiveBtn('shapes'))}
        >
          <Shapes className="h-[18px] w-[18px]" strokeWidth={2} />
          <span className="mt-0.5 text-[9.5px] font-medium leading-none tracking-tight whitespace-nowrap sm:text-[10px]">
            Shapes
          </span>
        </button>

        <button
          type="button"
          onClick={() => onToggleSheet(activeSheet === 'add' ? 'none' : 'add')}
          aria-label="Add text, note, or background"
          aria-expanded={activeSheet === 'add'}
          title="Add Text, Sticky Note, Image, or Live Background"
          className={btnClass(isActiveBtn('add'))}
        >
          <Plus className="h-[19px] w-[19px]" strokeWidth={2.2} />
          <span className="mt-0.5 text-[9.5px] font-medium leading-none tracking-tight whitespace-nowrap sm:text-[10px]">
            Add
          </span>
        </button>
      </div>
    </nav>
  );
}
