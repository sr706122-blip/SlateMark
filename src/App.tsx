import { useCallback, useEffect, useRef, useState } from 'react';
import { Canvas, FabricObject, Group, IText, PencilBrush, Point } from 'fabric';
import { AddSheet } from './components/AddSheet';
import { BackgroundContent } from './components/BackgroundContent';
import { BoardSheet } from './components/BoardSheet';
import { FloatingBubble } from './components/FloatingBubble';
import { PenSheet } from './components/PenSheet';
import { SelectionBar } from './components/SelectionBar';
import { ShapesSheet } from './components/ShapesSheet';
import { Toast } from './components/Toast';
import { ToolDock } from './components/ToolDock';
import { TopBar } from './components/TopBar';
import type {
  BackdropType,
  BackgroundMode,
  HighlighterSettings,
  PenSettings,
  SelectionInfo,
  ShapeSettings,
  ShapeType,
  SheetType,
  ToastState,
  ToolType,
} from './types/board';
import { clampZoom, getDefaultTextColor, hexToRgba, isDarkBackdrop } from './utils/color';
import {
  applySelectionStyling,
  centerViewportOnObjectsIfOffscreen,
  createShapeObject,
  createStickyNoteObject,
  createTextObject,
  exportBoardAsPng,
  findObjectNearScenePoint,
  insertImageFromDataUrl,
  loadStoredBoard,
  saveStoredBoard,
} from './utils/fabricHelpers';
import {
  canRedo as checkCanRedo,
  canUndo as checkCanUndo,
  createHistory,
  pushHistory,
  stepRedo,
  stepUndo,
} from './utils/history';
import { computePinchZoom, distanceBetweenPoints, midpointBetweenPoints, screenToScenePoint } from './utils/shapes';

const EMPTY_SELECTION: SelectionInfo = {
  count: 0,
  kind: 'none',
  color: '#00d2ff',
  hasFill: false,
  hasStroke: false,
};

const BACKDROP_CLASS_MAP: Record<BackdropType, string> = {
  dots: 'backdrop-dots',
  paper: 'backdrop-paper',
  grid: 'backdrop-grid',
  lined: 'backdrop-lined',
  dark: 'backdrop-dark',
  transparent: 'backdrop-transparent',
};

function describeSelection(objects: FabricObject[]): SelectionInfo {
  if (objects.length === 0) return EMPTY_SELECTION;
  if (objects.length > 1) {
    return { count: objects.length, kind: 'group', color: '#00d2ff', hasFill: false, hasStroke: true };
  }
  const obj = objects[0];
  const isText = obj instanceof IText;
  const rawData = (obj as FabricObject & { data?: { isSticky?: boolean } }).data;
  const isSticky = isText && (Boolean(rawData?.isSticky) || Boolean(obj.backgroundColor));
  if (isSticky) {
    const bg = typeof obj.backgroundColor === 'string' ? obj.backgroundColor : '#fde047';
    return { count: 1, kind: 'sticky', color: bg, hasFill: true, hasStroke: false };
  }
  if (isText) {
    const fill = typeof obj.fill === 'string' ? obj.fill : '#111827';
    return { count: 1, kind: 'text', color: fill, hasFill: true, hasStroke: false };
  }
  if (obj.type === 'image') {
    return { count: 1, kind: 'image', color: '#00d2ff', hasFill: false, hasStroke: false };
  }
  if (obj.type === 'path' && (!obj.fill || obj.fill === 'transparent')) {
    const stroke = typeof obj.stroke === 'string' ? obj.stroke : '#00d2ff';
    return { count: 1, kind: 'path', color: stroke, hasFill: false, hasStroke: true };
  }
  if (obj instanceof Group) {
    const strokeChild = obj.getObjects().find((c) => typeof c.stroke === 'string' && c.stroke !== 'transparent');
    const fillChild = obj.getObjects().find((c) => typeof c.fill === 'string' && c.fill !== 'transparent');
    return {
      count: 1,
      kind: 'shape',
      color: typeof strokeChild?.stroke === 'string' ? strokeChild.stroke : '#00d2ff',
      hasFill: Boolean(fillChild),
      hasStroke: true,
    };
  }
  const stroke = typeof obj.stroke === 'string' ? obj.stroke : '#00d2ff';
  return {
    count: 1,
    kind: 'shape',
    color: stroke,
    hasFill: Boolean(obj.fill && obj.fill !== 'transparent'),
    hasStroke: true,
  };
}

export default function App() {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasElRef = useRef<HTMLCanvasElement>(null);
  const canvasRef = useRef<Canvas | null>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const toastTimerRef = useRef<number | null>(null);

  const historyRef = useRef(createHistory<string>(undefined, 50));
  const isHistoryActionRef = useRef(false);
  const isErasingRef = useRef(false);
  const erasedDuringGestureRef = useRef(false);
  const panStateRef = useRef<{ lastX: number; lastY: number } | null>(null);
  const pinchStateRef = useRef<{
    initialDist: number;
    initialZoom: number;
    lastMid: { x: number; y: number };
  } | null>(null);

  const [activeTool, setActiveTool] = useState<ToolType>('pen');
  const [activeSheet, setActiveSheet] = useState<SheetType>('none');
  const [isMinimized, setIsMinimized] = useState(false);
  const [backdrop, setBackdrop] = useState<BackdropType>('dots');
  const [bgImage, setBgImage] = useState<string | null>(null);
  const [bgMode, setBgMode] = useState<BackgroundMode>('none');
  const [bgUrl, setBgUrl] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [objectCount, setObjectCount] = useState(0);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [selection, setSelection] = useState<SelectionInfo>(EMPTY_SELECTION);
  const [toast, setToast] = useState<ToastState | null>(null);

  const [penSettings, setPenSettings] = useState<PenSettings>({
    color: '#00d2ff',
    size: 4,
    opacity: 1,
  });

  const [highlighterSettings, setHighlighterSettings] = useState<HighlighterSettings>({
    color: '#f1c40f',
    size: 30,
    opacity: 0.42,
  });

  const [shapeSettings, setShapeSettings] = useState<ShapeSettings>({
    type: 'rect',
    strokeColor: '#00d2ff',
    strokeWidth: 4,
    enableFill: false,
    fillColor: '#1abc9c',
  });

  // Live refs so Fabric event callbacks always see the latest state
  const toolRef = useRef(activeTool);
  const backdropRef = useRef(backdrop);
  const bgImageRef = useRef(bgImage);
  const bgModeRef = useRef(bgMode);
  const bgUrlRef = useRef(bgUrl);
  const penRef = useRef(penSettings);
  const highlighterRef = useRef(highlighterSettings);

  useEffect(() => {
    toolRef.current = activeTool;
  }, [activeTool]);
  useEffect(() => {
    backdropRef.current = backdrop;
  }, [backdrop]);
  useEffect(() => {
    bgImageRef.current = bgImage;
  }, [bgImage]);
  useEffect(() => {
    bgModeRef.current = bgMode;
  }, [bgMode]);
  useEffect(() => {
    bgUrlRef.current = bgUrl;
  }, [bgUrl]);
  useEffect(() => {
    penRef.current = penSettings;
  }, [penSettings]);
  useEffect(() => {
    highlighterRef.current = highlighterSettings;
  }, [highlighterSettings]);

  const showToast = useCallback((next: ToastState, durationMs = 2600) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast(next);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, durationMs);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast(null);
  }, []);

  const syncHistoryIndicators = useCallback(() => {
    setCanUndo(checkCanUndo(historyRef.current));
    setCanRedo(checkCanRedo(historyRef.current));
  }, []);

  const persistCurrentBoard = useCallback(
    (
      canvasJson: string,
      nextBackdrop?: BackdropType,
      nextBg?: string | null,
      nextBgMode?: BackgroundMode,
      nextBgUrl?: string | null,
    ) => {
      saveStoredBoard({
        canvasJson,
        backdrop: nextBackdrop ?? backdropRef.current,
        bgImage: nextBg !== undefined ? nextBg : bgImageRef.current,
        bgMode: nextBgMode ?? bgModeRef.current,
        bgUrl: nextBgUrl !== undefined ? nextBgUrl : bgUrlRef.current,
      });
    },
    [],
  );

  const commitHistory = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || isHistoryActionRef.current) return;
    const snapshot = JSON.stringify(canvas.toJSON());
    historyRef.current = pushHistory(historyRef.current, snapshot);
    setObjectCount(canvas.getObjects().length);
    syncHistoryIndicators();
    persistCurrentBoard(snapshot);
  }, [persistCurrentBoard, syncHistoryIndicators]);

  const applyBrushForCurrentTool = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const tool = toolRef.current;

    if (tool === 'pen') {
      const brush = new PencilBrush(canvas);
      brush.color = hexToRgba(penRef.current.color, penRef.current.opacity);
      brush.width = penRef.current.size;
      canvas.freeDrawingBrush = brush;
      canvas.isDrawingMode = true;
      canvas.selection = false;
      canvas.freeDrawingCursor = 'none';
    } else if (tool === 'highlighter') {
      const brush = new PencilBrush(canvas);
      brush.color = hexToRgba(highlighterRef.current.color, highlighterRef.current.opacity);
      brush.width = highlighterRef.current.size;
      canvas.freeDrawingBrush = brush;
      canvas.isDrawingMode = true;
      canvas.selection = false;
      canvas.freeDrawingCursor = 'none';
    } else if (tool === 'select') {
      canvas.isDrawingMode = false;
      canvas.selection = true;
      canvas.defaultCursor = 'default';
      canvas.hoverCursor = 'move';
    } else if (tool === 'pan' || tool === 'interact') {
      canvas.isDrawingMode = false;
      canvas.selection = false;
      canvas.defaultCursor = tool === 'interact' ? 'default' : 'grab';
      canvas.hoverCursor = tool === 'interact' ? 'default' : 'grab';
    } else if (tool === 'eraser') {
      canvas.isDrawingMode = false;
      canvas.selection = false;
      canvas.defaultCursor = 'none';
      canvas.hoverCursor = 'none';
    }

    if (tool !== 'select') {
      canvas.discardActiveObject();
      setSelection(EMPTY_SELECTION);
    }
    canvas.requestRenderAll();
  }, []);

  // Initialize Fabric 7 Canvas once
  useEffect(() => {
    const el = canvasElRef.current;
    if (!el) return;

    const canvas = new Canvas(el, {
      width: window.innerWidth,
      height: window.innerHeight,
      isDrawingMode: true,
      selection: false,
      preserveObjectStacking: true,
      stopContextMenu: true,
      fireRightClick: false,
    });
    canvasRef.current = canvas;

    // Restore persisted board or seed empty history
    const stored = loadStoredBoard();
    if (stored) {
      setBackdrop(stored.backdrop);
      backdropRef.current = stored.backdrop;
      if (stored.bgImage) {
        setBgImage(stored.bgImage);
        bgImageRef.current = stored.bgImage;
      }
      if (stored.bgMode) {
        setBgMode(stored.bgMode);
        bgModeRef.current = stored.bgMode;
      }
      if (stored.bgUrl) {
        setBgUrl(stored.bgUrl);
        bgUrlRef.current = stored.bgUrl;
      }
      isHistoryActionRef.current = true;
      canvas
        .loadFromJSON(stored.canvasJson)
        .then(() => {
          canvas.getObjects().forEach((o) => applySelectionStyling(o));
          centerViewportOnObjectsIfOffscreen(canvas);
          canvas.requestRenderAll();
          historyRef.current = createHistory(JSON.stringify(canvas.toJSON()), 50);
          setObjectCount(canvas.getObjects().length);
          syncHistoryIndicators();
          isHistoryActionRef.current = false;
          applyBrushForCurrentTool();
        })
        .catch(() => {
          historyRef.current = createHistory(JSON.stringify(canvas.toJSON()), 50);
          syncHistoryIndicators();
          isHistoryActionRef.current = false;
          applyBrushForCurrentTool();
        });
    } else {
      historyRef.current = createHistory(JSON.stringify(canvas.toJSON()), 50);
      syncHistoryIndicators();
      applyBrushForCurrentTool();
    }

    const handleSelection = () => {
      setSelection(describeSelection(canvas.getActiveObjects()));
    };

    const handleModified = () => commitHistory();
    const handlePathCreated = () => {
      // Newly created strokes remain unselectable while drawing, styled when selected later
      const objs = canvas.getObjects();
      const last = objs[objs.length - 1];
      if (last) applySelectionStyling(last);
      commitHistory();
    };

    canvas.on('selection:created', handleSelection);
    canvas.on('selection:updated', handleSelection);
    canvas.on('selection:cleared', () => setSelection(EMPTY_SELECTION));
    canvas.on('object:modified', handleModified);
    canvas.on('path:created', handlePathCreated);
    canvas.on('text:editing:exited', handleModified);

    // Canvas mouse/touch interactions for Pan & Swipe-to-Erase
    canvas.on('mouse:down', (opt) => {
      const e = opt.e as MouseEvent | TouchEvent;
      if ('touches' in e && e.touches.length > 1) return;

      const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
      const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

      if (toolRef.current === 'pan') {
        panStateRef.current = { lastX: clientX, lastY: clientY };
        canvas.defaultCursor = 'grabbing';
        return;
      }

      if (toolRef.current === 'eraser') {
        isErasingRef.current = true;
        erasedDuringGestureRef.current = false;
        const vpt = canvas.viewportTransform ?? [1, 0, 0, 1, 0, 0];
        const pt = screenToScenePoint(clientX, clientY, vpt);
        const target = opt.target ?? findObjectNearScenePoint(canvas, pt.x, pt.y, 20);
        if (target) {
          canvas.remove(target);
          erasedDuringGestureRef.current = true;
          canvas.requestRenderAll();
        }
      }
    });

    canvas.on('mouse:move', (opt) => {
      const e = opt.e as MouseEvent | TouchEvent | PointerEvent;
      if ('touches' in e && e.touches.length > 1) return;

      const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
      const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
      const isMousePointer =
        !('touches' in e) && (!('pointerType' in e) || e.pointerType === 'mouse');

      // Update floating brush preview only for fine mouse pointers
      const cursorEl = cursorRef.current;
      if (cursorEl) {
        if (isMousePointer && ['pen', 'highlighter', 'eraser'].includes(toolRef.current)) {
          const size =
            toolRef.current === 'eraser'
              ? 32
              : toolRef.current === 'highlighter'
                ? highlighterRef.current.size * (canvas.getZoom() || 1)
                : Math.max(6, penRef.current.size * (canvas.getZoom() || 1));
          const color =
            toolRef.current === 'eraser'
              ? 'rgba(255, 71, 87, 0.25)'
              : toolRef.current === 'highlighter'
                ? hexToRgba(highlighterRef.current.color, Math.max(0.28, highlighterRef.current.opacity))
                : hexToRgba(penRef.current.color, penRef.current.opacity);
          cursorEl.style.display = 'block';
          cursorEl.style.width = `${size}px`;
          cursorEl.style.height = `${size}px`;
          cursorEl.style.left = `${clientX}px`;
          cursorEl.style.top = `${clientY}px`;
          cursorEl.style.backgroundColor = color;
          cursorEl.style.borderRadius = toolRef.current === 'eraser' ? '8px' : '9999px';
          cursorEl.style.border =
            toolRef.current === 'eraser'
              ? '2px solid #ff4757'
              : '1.5px solid rgba(15, 23, 42, 0.45)';
        } else {
          cursorEl.style.display = 'none';
        }
      }

      if (toolRef.current === 'pan' && panStateRef.current) {
        const dx = clientX - panStateRef.current.lastX;
        const dy = clientY - panStateRef.current.lastY;
        panStateRef.current = { lastX: clientX, lastY: clientY };
        canvas.relativePan(new Point(dx, dy));
        return;
      }

      if (toolRef.current === 'eraser' && isErasingRef.current) {
        const vpt = canvas.viewportTransform ?? [1, 0, 0, 1, 0, 0];
        const pt = screenToScenePoint(clientX, clientY, vpt);
        const target = findObjectNearScenePoint(canvas, pt.x, pt.y, 20);
        if (target) {
          canvas.remove(target);
          erasedDuringGestureRef.current = true;
          canvas.requestRenderAll();
        }
      }
    });

    canvas.on('mouse:up', () => {
      if (panStateRef.current) {
        panStateRef.current = null;
        canvas.defaultCursor = 'grab';
      }
      if (isErasingRef.current) {
        isErasingRef.current = false;
        if (erasedDuringGestureRef.current) {
          erasedDuringGestureRef.current = false;
          commitHistory();
        }
      }
    });

    canvas.on('mouse:out', () => {
      if (cursorRef.current) cursorRef.current.style.display = 'none';
    });

    // Mouse wheel zoom
    canvas.on('mouse:wheel', (opt) => {
      const evt = opt.e as WheelEvent;
      evt.preventDefault();
      evt.stopPropagation();
      const nextZoom = clampZoom(canvas.getZoom() * (0.999 ** evt.deltaY));
      canvas.zoomToPoint(new Point(evt.offsetX, evt.offsetY), nextZoom);
      setZoom(nextZoom);
    });

    const handleResize = () => {
      canvas.setDimensions({ width: window.innerWidth, height: window.innerHeight });
      canvas.requestRenderAll();
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      canvas.dispose();
      canvasRef.current = null;
    };
  }, [applyBrushForCurrentTool, commitHistory, syncHistoryIndicators]);

  // Sync brush whenever tool/pen/highlighter settings change
  useEffect(() => {
    applyBrushForCurrentTool();
  }, [activeTool, penSettings, highlighterSettings, applyBrushForCurrentTool]);

  // Native multi-touch pinch-to-zoom & 2-finger pan on the canvas stage
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const handleTouchStart = (e: TouchEvent) => {
      const canvas = canvasRef.current;
      if (!canvas || e.touches.length !== 2) return;
      const a = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      const b = { x: e.touches[1].clientX, y: e.touches[1].clientY };
      pinchStateRef.current = {
        initialDist: distanceBetweenPoints(a, b),
        initialZoom: canvas.getZoom(),
        lastMid: midpointBetweenPoints(a, b),
      };
      // Temporarily disable drawing during 2-finger gesture
      canvas.isDrawingMode = false;
    };

    const handleTouchMove = (e: TouchEvent) => {
      const canvas = canvasRef.current;
      const pinch = pinchStateRef.current;
      if (!canvas || !pinch || e.touches.length !== 2) return;
      e.preventDefault();

      const a = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      const b = { x: e.touches[1].clientX, y: e.touches[1].clientY };
      const dist = distanceBetweenPoints(a, b);
      const mid = midpointBetweenPoints(a, b);

      const nextZoom = computePinchZoom(pinch.initialZoom, pinch.initialDist, dist);
      canvas.zoomToPoint(new Point(mid.x, mid.y), nextZoom);

      const dx = mid.x - pinch.lastMid.x;
      const dy = mid.y - pinch.lastMid.y;
      if (dx !== 0 || dy !== 0) {
        canvas.relativePan(new Point(dx, dy));
      }
      pinch.lastMid = mid;
      setZoom(nextZoom);
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2 && pinchStateRef.current) {
        pinchStateRef.current = null;
        applyBrushForCurrentTool();
      }
    };

    stage.addEventListener('touchstart', handleTouchStart, { passive: true });
    stage.addEventListener('touchmove', handleTouchMove, { passive: false });
    stage.addEventListener('touchend', handleTouchEnd, { passive: true });
    stage.addEventListener('touchcancel', handleTouchEnd, { passive: true });

    return () => {
      stage.removeEventListener('touchstart', handleTouchStart);
      stage.removeEventListener('touchmove', handleTouchMove);
      stage.removeEventListener('touchend', handleTouchEnd);
      stage.removeEventListener('touchcancel', handleTouchEnd);
    };
  }, [applyBrushForCurrentTool]);

  const handleUndo = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const result = stepUndo(historyRef.current);
    if (result.snapshot === null) return;
    historyRef.current = result.state;
    isHistoryActionRef.current = true;
    canvas.loadFromJSON(result.snapshot).then(() => {
      canvas.getObjects().forEach((o) => applySelectionStyling(o));
      canvas.requestRenderAll();
      setObjectCount(canvas.getObjects().length);
      setSelection(EMPTY_SELECTION);
      syncHistoryIndicators();
      persistCurrentBoard(result.snapshot!);
      isHistoryActionRef.current = false;
    });
  }, [persistCurrentBoard, syncHistoryIndicators]);

  const handleRedo = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const result = stepRedo(historyRef.current);
    if (result.snapshot === null) return;
    historyRef.current = result.state;
    isHistoryActionRef.current = true;
    canvas.loadFromJSON(result.snapshot).then(() => {
      canvas.getObjects().forEach((o) => applySelectionStyling(o));
      canvas.requestRenderAll();
      setObjectCount(canvas.getObjects().length);
      setSelection(EMPTY_SELECTION);
      syncHistoryIndicators();
      persistCurrentBoard(result.snapshot!);
      isHistoryActionRef.current = false;
    });
  }, [persistCurrentBoard, syncHistoryIndicators]);

  const handleDeleteSelected = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const active = canvas.getActiveObjects();
    if (active.length === 0) return;
    active.forEach((obj) => canvas.remove(obj));
    canvas.discardActiveObject();
    canvas.requestRenderAll();
    setSelection(EMPTY_SELECTION);
    commitHistory();
  }, [commitHistory]);

  const handleDuplicateSelected = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const active = canvas.getActiveObject();
    if (!active) return;
    active.clone().then((cloned) => {
      cloned.set({
        left: (active.left ?? 0) + 24,
        top: (active.top ?? 0) + 24,
      });
      applySelectionStyling(cloned);
      canvas.add(cloned);
      canvas.setActiveObject(cloned);
      canvas.requestRenderAll();
      setSelection(describeSelection(canvas.getActiveObjects()));
      commitHistory();
    });
  }, [commitHistory]);

  const handleBringForward = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.getActiveObjects().forEach((obj) => canvas.bringObjectForward(obj));
    canvas.requestRenderAll();
    commitHistory();
  }, [commitHistory]);

  const handleSendBackward = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.getActiveObjects().forEach((obj) => canvas.sendObjectBackwards(obj));
    canvas.requestRenderAll();
    commitHistory();
  }, [commitHistory]);

  const handleChangeSelectedColor = useCallback(
    (color: string) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const objects = canvas.getActiveObjects();
      objects.forEach((obj) => {
        if (obj instanceof IText) {
          const rawData = (obj as FabricObject & { data?: { isSticky?: boolean } }).data;
          if (rawData?.isSticky || obj.backgroundColor) {
            obj.set({ backgroundColor: color, textBackgroundColor: color });
          } else {
            obj.set({ fill: color });
          }
        } else if (obj instanceof Group) {
          obj.getObjects().forEach((child) => {
            if (child.stroke && child.stroke !== 'transparent') {
              child.set({ stroke: color });
            }
          });
        } else if (obj.type !== 'image') {
          obj.set({ stroke: color });
        }
      });
      canvas.requestRenderAll();
      setSelection(describeSelection(objects));
      commitHistory();
    },
    [commitHistory],
  );

  const handleInsertShape = useCallback(
    (overrideType?: ShapeType) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const nextSettings = overrideType ? { ...shapeSettings, type: overrideType } : shapeSettings;
      const shape = createShapeObject(canvas, nextSettings);
      canvas.add(shape);
      setActiveTool('select');
      toolRef.current = 'select';
      applyBrushForCurrentTool();
      canvas.setActiveObject(shape);
      canvas.requestRenderAll();
      setSelection(describeSelection([shape]));
      setActiveSheet('none');
      commitHistory();
    },
    [applyBrushForCurrentTool, commitHistory, shapeSettings],
  );

  const handleAddText = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const text = createTextObject(canvas, backdropRef.current);
    canvas.add(text);
    setActiveTool('select');
    toolRef.current = 'select';
    applyBrushForCurrentTool();
    canvas.setActiveObject(text);
    canvas.requestRenderAll();
    setSelection(describeSelection([text]));
    setActiveSheet('none');
    commitHistory();
  }, [applyBrushForCurrentTool, commitHistory]);

  const handleAddSticky = useCallback(
    (bgColor: string) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const sticky = createStickyNoteObject(canvas, bgColor);
      canvas.add(sticky);
      setActiveTool('select');
      toolRef.current = 'select';
      applyBrushForCurrentTool();
      canvas.setActiveObject(sticky);
      canvas.requestRenderAll();
      setSelection(describeSelection([sticky]));
      setActiveSheet('none');
      commitHistory();
    },
    [applyBrushForCurrentTool, commitHistory],
  );

  const handleInsertImage = useCallback(
    (dataUrl: string) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      setActiveTool('select');
      toolRef.current = 'select';
      applyBrushForCurrentTool();
      insertImageFromDataUrl(canvas, dataUrl)
        .then((img) => {
          setSelection(describeSelection([img]));
          setActiveSheet('none');
          commitHistory();
          showToast({ message: 'Image inserted' });
        })
        .catch(() => {
          showToast({ message: 'Could not load image' });
        });
    },
    [applyBrushForCurrentTool, commitHistory, showToast],
  );

  const handleSelectTool = useCallback(
    (tool: ToolType) => {
      setActiveTool(tool);
      toolRef.current = tool;
      if (tool === 'interact') {
        if (bgModeRef.current === 'none') {
          showToast({ message: 'Interact mode on — tap Add for background content' }, 3000);
        } else {
          showToast({ message: 'Background active — menu stays clickable' }, 2400);
        }
      }
    },
    [showToast],
  );

  const handleSetBackgroundPhoto = useCallback(
    (dataUrl: string) => {
      setBgImage(dataUrl);
      bgImageRef.current = dataUrl;
      setBgMode('photo');
      bgModeRef.current = 'photo';
      setBgUrl(null);
      bgUrlRef.current = null;
      const canvas = canvasRef.current;
      if (canvas) {
        persistCurrentBoard(JSON.stringify(canvas.toJSON()), backdropRef.current, dataUrl, 'photo', null);
      }
      setActiveSheet('none');
      showToast({ message: 'Photo set as background' });
    },
    [persistCurrentBoard, showToast],
  );

  const handleSetBackgroundWebpage = useCallback(
    (url: string) => {
      setBgMode('webpage');
      bgModeRef.current = 'webpage';
      setBgUrl(url);
      bgUrlRef.current = url;
      setBgImage(null);
      bgImageRef.current = null;
      const canvas = canvasRef.current;
      if (canvas) {
        persistCurrentBoard(JSON.stringify(canvas.toJSON()), backdropRef.current, null, 'webpage', url);
      }
      setActiveSheet('none');
      handleSelectTool('interact');
    },
    [handleSelectTool, persistCurrentBoard],
  );

  const handleUseSampleBackground = useCallback(() => {
    setBgMode('sample');
    bgModeRef.current = 'sample';
    setBgUrl(null);
    bgUrlRef.current = null;
    setBgImage(null);
    bgImageRef.current = null;
    const canvas = canvasRef.current;
    if (canvas) {
      persistCurrentBoard(JSON.stringify(canvas.toJSON()), backdropRef.current, null, 'sample', null);
    }
    setActiveSheet('none');
    handleSelectTool('interact');
  }, [handleSelectTool, persistCurrentBoard]);

  const handleClearBackgroundContent = useCallback(() => {
    setBgImage(null);
    bgImageRef.current = null;
    setBgMode('none');
    bgModeRef.current = 'none';
    setBgUrl(null);
    bgUrlRef.current = null;
    const canvas = canvasRef.current;
    if (canvas) {
      persistCurrentBoard(JSON.stringify(canvas.toJSON()), backdropRef.current, null, 'none', null);
    }
    if (toolRef.current === 'interact') {
      setActiveTool('pen');
      toolRef.current = 'pen';
    }
    showToast({ message: 'Background content removed' });
  }, [persistCurrentBoard, showToast]);

  const handleChangeBackdrop = useCallback(
    (next: BackdropType) => {
      setBackdrop(next);
      backdropRef.current = next;
      // Gently switch default ink if user hasn't picked a custom contrasting color
      if (next === 'dark' && penRef.current.color === '#111827') {
        setPenSettings((p) => ({ ...p, color: '#00d2ff' }));
      }
      const canvas = canvasRef.current;
      if (canvas) {
        persistCurrentBoard(JSON.stringify(canvas.toJSON()), next);
      }
    },
    [persistCurrentBoard],
  );

  const handleZoomBy = useCallback((factor: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const nextZoom = clampZoom(canvas.getZoom() * factor);
    canvas.zoomToPoint(new Point(canvas.getWidth() / 2, canvas.getHeight() / 2), nextZoom);
    setZoom(nextZoom);
  }, []);

  const handleResetZoom = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    setZoom(1);
  }, []);

  const handleExportPng = useCallback(
    async (includeBackdrop: boolean) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      try {
        const dataUrl = await exportBoardAsPng(canvas, backdropRef.current, bgImageRef.current, includeBackdrop);
        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = `slatemark-${Date.now()}.png`;
        link.click();
        setActiveSheet('none');
        showToast({ message: includeBackdrop ? 'PNG exported' : 'Transparent PNG exported' });
      } catch {
        showToast({ message: 'Export failed' });
      }
    },
    [showToast],
  );

  const handleClearBoard = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.clear();
    canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    setZoom(1);
    setSelection(EMPTY_SELECTION);
    setBgImage(null);
    bgImageRef.current = null;
    commitHistory();
    applyBrushForCurrentTool();
    showToast(
      {
        message: 'Board cleared',
        actionLabel: 'Undo',
        onAction: handleUndo,
      },
      4500,
    );
  }, [applyBrushForCurrentTool, commitHistory, handleUndo, showToast]);

  // Desktop keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const canvas = canvasRef.current;
      const activeObj = canvas?.getActiveObject();
      if (activeObj instanceof IText && activeObj.isEditing) return;

      const isMod = e.metaKey || e.ctrlKey;
      if (isMod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if ((isMod && e.key.toLowerCase() === 'z' && e.shiftKey) || (isMod && e.key.toLowerCase() === 'y')) {
        e.preventDefault();
        handleRedo();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (activeObj) {
          e.preventDefault();
          handleDeleteSelected();
        }
      } else if (!isMod && !e.altKey) {
        const key = e.key.toLowerCase();
        if (key === 'v') handleSelectTool('select');
        else if (key === 'b' || key === 'h') handleSelectTool('interact');
        else if (key === 'p') handleSelectTool('pen');
        else if (key === 'm') handleSelectTool('highlighter');
        else if (key === 'e') handleSelectTool('eraser');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleDeleteSelected, handleRedo, handleSelectTool, handleUndo]);

  const isDark = isDarkBackdrop(backdrop);
  const isPassThrough = activeTool === 'interact';
  const hasBgContent = bgMode !== 'none';

  return (
    <main
      className={`relative h-[100dvh] w-screen overflow-hidden select-none ${BACKDROP_CLASS_MAP[backdrop]}`}
      data-tool={activeTool}
      data-object-count={objectCount}
      data-backdrop={backdrop}
      data-zoom={Math.round(zoom * 100)}
      data-minimized={isMinimized ? 'true' : 'false'}
      data-pass-through={isPassThrough ? 'true' : 'false'}
      data-bg-mode={bgMode}
    >
      {/* Interactive background content layer underneath the transparent annotation canvas */}
      <BackgroundContent mode={bgMode} photoUrl={bgImage} webpageUrl={bgUrl} />

      {/* Subtle empty-state prompt */}
      {objectCount === 0 && !hasBgContent && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center px-8 text-center"
        >
          <p
            className="font-display text-sm font-medium tracking-tight sm:text-base"
            style={{ color: isDark ? 'rgba(243,246,249,0.34)' : 'rgba(15,23,42,0.32)' }}
          >
            Draw anywhere, or tap Add to load content underneath
          </p>
        </div>
      )}

      {/* Full-bleed interactive Fabric 7 annotation stage (click-through when Interact mode is on) */}
      <div
        ref={stageRef}
        className={`fixed inset-0 z-20 h-full w-full ${
          isPassThrough ? 'pointer-events-none pass-through' : 'pointer-events-auto touch-none'
        }`}
      >
        <canvas ref={canvasElRef} data-testid="drawing-canvas" />
      </div>

      {/* Mouse-only brush cursor preview */}
      <div
        ref={cursorRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-25 hidden -translate-x-1/2 -translate-y-1/2 will-change-transform"
      />

      {/* Non-blocking Toast */}
      <Toast toast={toast} onDismiss={dismissToast} />

      {/* Minimized draggable floating menu bubble */}
      {isMinimized ? (
        <FloatingBubble isPassThrough={isPassThrough} onRestore={() => setIsMinimized(false)} />
      ) : (
        <>
          <TopBar
            canUndo={canUndo}
            canRedo={canRedo}
            zoom={zoom}
            isBoardSheetOpen={activeSheet === 'board'}
            onUndo={handleUndo}
            onRedo={handleRedo}
            onResetZoom={handleResetZoom}
            onToggleBoardSheet={() => setActiveSheet((s) => (s === 'board' ? 'none' : 'board'))}
            onMinimize={() => {
              setActiveSheet('none');
              setIsMinimized(true);
            }}
          />

          {activeSheet === 'none' && (
            <SelectionBar
              selection={selection}
              onDuplicate={handleDuplicateSelected}
              onBringForward={handleBringForward}
              onSendBackward={handleSendBackward}
              onDelete={handleDeleteSelected}
              onChangeColor={handleChangeSelectedColor}
            />
          )}

          <ToolDock
            activeTool={activeTool}
            activeSheet={activeSheet}
            penColor={penSettings.color}
            highlighterColor={highlighterSettings.color}
            onSelectTool={handleSelectTool}
            onToggleSheet={(sheet) => setActiveSheet(sheet)}
          />
        </>
      )}

      {/* Sheets */}
      <PenSheet
        open={activeSheet === 'pen'}
        mode="pen"
        color={penSettings.color}
        size={penSettings.size}
        opacity={penSettings.opacity}
        onChangeColor={(color) => setPenSettings((s) => ({ ...s, color }))}
        onChangeSize={(size) => setPenSettings((s) => ({ ...s, size }))}
        onChangeOpacity={(opacity) => setPenSettings((s) => ({ ...s, opacity }))}
        onClose={() => setActiveSheet('none')}
      />

      <PenSheet
        open={activeSheet === 'highlighter'}
        mode="highlighter"
        color={highlighterSettings.color}
        size={highlighterSettings.size}
        opacity={highlighterSettings.opacity}
        onChangeColor={(color) => setHighlighterSettings((s) => ({ ...s, color }))}
        onChangeSize={(size) => setHighlighterSettings((s) => ({ ...s, size }))}
        onChangeOpacity={(opacity) => setHighlighterSettings((s) => ({ ...s, opacity }))}
        onClose={() => setActiveSheet('none')}
      />

      <ShapesSheet
        open={activeSheet === 'shapes'}
        settings={shapeSettings}
        onChange={(patch) => setShapeSettings((s) => ({ ...s, ...patch }))}
        onInsert={handleInsertShape}
        onClose={() => setActiveSheet('none')}
      />

      <AddSheet
        open={activeSheet === 'add'}
        bgMode={bgMode}
        onAddText={handleAddText}
        onAddSticky={handleAddSticky}
        onInsertImage={handleInsertImage}
        onSetBackgroundPhoto={handleSetBackgroundPhoto}
        onSetBackgroundWebpage={handleSetBackgroundWebpage}
        onUseSampleBackground={handleUseSampleBackground}
        onClearBackgroundContent={handleClearBackgroundContent}
        onClose={() => setActiveSheet('none')}
      />

      <BoardSheet
        open={activeSheet === 'board'}
        backdrop={backdrop}
        hasBgImage={hasBgContent}
        zoom={zoom}
        objectCount={objectCount}
        onChangeBackdrop={handleChangeBackdrop}
        onRemoveBgImage={handleClearBackgroundContent}
        onZoomIn={() => handleZoomBy(1.2)}
        onZoomOut={() => handleZoomBy(1 / 1.2)}
        onResetZoom={handleResetZoom}
        onExportPng={handleExportPng}
        onClearBoard={handleClearBoard}
        onClose={() => setActiveSheet('none')}
      />
    </main>
  );
}
