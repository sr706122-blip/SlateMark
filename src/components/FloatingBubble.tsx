import { useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { Maximize2, MousePointerClick, PenTool } from 'lucide-react';

interface FloatingBubbleProps {
  isPassThrough: boolean;
  onRestore: () => void;
}

export function FloatingBubble({ isPassThrough, onRestore }: FloatingBubbleProps) {
  const bubbleRef = useRef<HTMLButtonElement>(null);
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
  } | null>(null);

  const handlePointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const rect = bubbleRef.current?.getBoundingClientRect();
    if (!rect) return;
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      originX: rect.left,
      originY: rect.top,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    const el = bubbleRef.current;
    if (!drag || !el) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (Math.hypot(dx, dy) > 6) {
      drag.moved = true;
    }
    if (!drag.moved) return;

    const maxX = Math.max(8, window.innerWidth - el.offsetWidth - 8);
    const maxY = Math.max(8, window.innerHeight - el.offsetHeight - 8);
    setPosition({
      x: Math.max(8, Math.min(maxX, drag.originX + dx)),
      y: Math.max(8, Math.min(maxY, drag.originY + dy)),
    });
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const wasDrag = dragRef.current?.moved ?? false;
    dragRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (!wasDrag) {
      onRestore();
    }
  };

  return (
    <button
      ref={bubbleRef}
      type="button"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => {
        dragRef.current = null;
      }}
      style={
        position
          ? { left: `${position.x}px`, top: `${position.y}px`, right: 'auto', bottom: 'auto' }
          : undefined
      }
      aria-label="Show floating menu"
      title="Tap to open menu · Drag to move"
      className={`animate-fade-in fixed right-4 bottom-5 z-50 flex min-h-[48px] touch-none items-center gap-2 rounded-2xl border px-3.5 text-xs font-semibold text-white shadow-2xl shadow-black/40 backdrop-blur-xl transition-colors active:scale-95 ${
        isPassThrough
          ? 'border-[#00d2ff]/60 bg-[#132029]/95'
          : 'border-white/15 bg-[#1a2229]/95'
      }`}
    >
      {isPassThrough ? (
        <MousePointerClick className="h-4 w-4 text-[#00d2ff]" strokeWidth={2.2} />
      ) : (
        <PenTool className="h-4 w-4 text-[#00d2ff]" strokeWidth={2.2} />
      )}
      <span>Tools</span>
      <Maximize2 className="h-3.5 w-3.5 text-[#98a6b3]" strokeWidth={2} />
    </button>
  );
}
