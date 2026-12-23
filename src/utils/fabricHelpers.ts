import {
  Canvas,
  Circle,
  Ellipse,
  FabricImage,
  FabricObject,
  Group,
  IText,
  Line,
  Path,
  Point,
  Rect,
  Triangle,
} from 'fabric';
import type { BackdropType, BackgroundMode, ShapeSettings } from '../types/board';
import { getDefaultTextColor, getStickyTextColor } from './color';
import { SHAPE_FILL_PATHS, SHAPE_PATHS, isPointNearBox, screenToScenePoint } from './shapes';

export const STORAGE_KEY = 'slatemark_board_v1';

export interface StoredBoardState {
  canvasJson: string;
  backdrop: BackdropType;
  bgImage?: string | null;
  bgMode?: BackgroundMode;
  bgUrl?: string | null;
}

export function getViewportCenter(canvas: Canvas): { x: number; y: number } {
  const vpt = canvas.viewportTransform ?? [1, 0, 0, 1, 0, 0];
  return screenToScenePoint(canvas.getWidth() / 2, canvas.getHeight() / 2, vpt);
}

export function createShapeObject(canvas: Canvas, settings: ShapeSettings): FabricObject {
  const center = getViewportCenter(canvas);
  const fill = settings.enableFill ? settings.fillColor : 'transparent';

  const baseProps = {
    left: center.x,
    top: center.y,
    originX: 'center' as const,
    originY: 'center' as const,
    stroke: settings.strokeColor,
    strokeWidth: settings.strokeWidth,
    strokeUniform: true,
    strokeLineCap: 'round' as const,
    strokeLineJoin: 'round' as const,
    fill,
    transparentCorners: false,
    cornerColor: '#00d2ff',
    cornerStrokeColor: '#0f172a',
    borderColor: '#00d2ff',
    cornerSize: 12,
    touchCornerSize: 28,
    padding: 6,
  };

  const scale = Math.min(canvas.getWidth(), canvas.getHeight()) < 480 ? 1.05 : 1.25;

  switch (settings.type) {
    case 'rect':
      return new Rect({ ...baseProps, width: 120 * scale, height: 96 * scale, rx: 4, ry: 4 });
    case 'circle':
      return new Circle({ ...baseProps, radius: 56 * scale });
    case 'oval':
      return new Ellipse({ ...baseProps, rx: 76 * scale, ry: 46 * scale });
    case 'triangle':
      return new Triangle({ ...baseProps, width: 118 * scale, height: 108 * scale });
    case 'line':
      return new Line([0, 0, 150 * scale, 0], { ...baseProps, fill: 'transparent' });
    case 'cube':
    case 'cylinder':
    case 'cone': {
      const fillPath = new Path(SHAPE_FILL_PATHS[settings.type], {
        fill,
        stroke: 'transparent',
        strokeWidth: settings.strokeWidth,
        strokeUniform: true,
        strokeLineCap: 'round',
        strokeLineJoin: 'round',
        originX: 'center',
        originY: 'center',
        left: 0,
        top: 0,
      });
      const wirePath = new Path(SHAPE_PATHS[settings.type], {
        fill: 'transparent',
        stroke: settings.strokeColor,
        strokeWidth: settings.strokeWidth,
        strokeUniform: true,
        strokeLineCap: 'round',
        strokeLineJoin: 'round',
        originX: 'center',
        originY: 'center',
        left: 0,
        top: 0,
      });
      const group = new Group([fillPath, wirePath], {
        left: center.x,
        top: center.y,
        originX: 'center',
        originY: 'center',
        scaleX: scale,
        scaleY: scale,
        transparentCorners: false,
        cornerColor: '#00d2ff',
        cornerStrokeColor: '#0f172a',
        borderColor: '#00d2ff',
        cornerSize: 12,
        touchCornerSize: 28,
        padding: 6,
      });
      return group;
    }
  }
}

export function centerViewportOnObjectsIfOffscreen(canvas: Canvas): void {
  const objects = canvas.getObjects();
  if (objects.length === 0) return;
  const w = canvas.getWidth();
  const h = canvas.getHeight();
  const vpt = canvas.viewportTransform ?? [1, 0, 0, 1, 0, 0];

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let anyVisible = false;

  for (const obj of objects) {
    const r = obj.getBoundingRect();
    const sx = r.left * vpt[0] + vpt[4];
    const sy = r.top * vpt[3] + vpt[5];
    const sw = r.width * vpt[0];
    const sh = r.height * vpt[3];
    if (sx + sw > 0 && sx < w && sy + sh > 0 && sy < h) {
      anyVisible = true;
    }
    minX = Math.min(minX, sx);
    minY = Math.min(minY, sy);
    maxX = Math.max(maxX, sx + sw);
    maxY = Math.max(maxY, sy + sh);
  }

  if (!anyVisible && Number.isFinite(minX)) {
    const contentCenterX = (minX + maxX) / 2;
    const contentCenterY = (minY + maxY) / 2;
    canvas.relativePan(new Point(w / 2 - contentCenterX, h / 2 - contentCenterY));
    canvas.requestRenderAll();
  }
}

export function applySelectionStyling(obj: FabricObject): void {
  obj.set({
    transparentCorners: false,
    cornerColor: '#00d2ff',
    cornerStrokeColor: '#0f172a',
    borderColor: '#00d2ff',
    cornerSize: 12,
    touchCornerSize: 28,
    padding: 6,
  });
}

export function createTextObject(canvas: Canvas, backdrop: BackdropType, color?: string): IText {
  const center = getViewportCenter(canvas);
  const text = new IText('Tap to edit', {
    left: center.x,
    top: center.y,
    originX: 'center',
    originY: 'center',
    fontFamily: 'DM Sans, system-ui, sans-serif',
    fontSize: 28,
    fontWeight: 600,
    fill: color ?? getDefaultTextColor(backdrop),
    textAlign: 'left',
  });
  applySelectionStyling(text);
  return text;
}

export function createStickyNoteObject(canvas: Canvas, bgColor: string): IText {
  const center = getViewportCenter(canvas);
  const text = new IText('Note...', {
    left: center.x,
    top: center.y,
    originX: 'center',
    originY: 'center',
    fontFamily: 'DM Sans, system-ui, sans-serif',
    fontSize: 22,
    fontWeight: 500,
    fill: getStickyTextColor(bgColor),
    backgroundColor: bgColor,
    textBackgroundColor: bgColor,
    padding: 18,
    textAlign: 'left',
    data: { isSticky: true },
  } as ConstructorParameters<typeof IText>[1]);
  applySelectionStyling(text);
  return text;
}

export async function insertImageFromDataUrl(canvas: Canvas, dataUrl: string): Promise<FabricImage> {
  const img = await FabricImage.fromURL(dataUrl);
  const center = getViewportCenter(canvas);
  const maxDim = Math.min(canvas.getWidth() * 0.72, canvas.getHeight() * 0.56, 460);
  const currentMax = Math.max(img.width ?? 1, img.height ?? 1);
  const scale = currentMax > maxDim ? maxDim / currentMax : 1;

  img.set({
    left: center.x,
    top: center.y,
    originX: 'center',
    originY: 'center',
    scaleX: scale,
    scaleY: scale,
  });
  applySelectionStyling(img);
  canvas.add(img);
  canvas.setActiveObject(img);
  canvas.requestRenderAll();
  return img;
}

export function findObjectNearScenePoint(
  canvas: Canvas,
  sceneX: number,
  sceneY: number,
  tolerancePx = 18,
): FabricObject | null {
  const zoom = canvas.getZoom() || 1;
  const tol = tolerancePx / zoom;
  const objects = canvas.getObjects();

  for (let i = objects.length - 1; i >= 0; i--) {
    const obj = objects[i];
    if (!obj.visible || obj.evented === false) continue;
    const rect = obj.getBoundingRect();
    if (isPointNearBox({ x: sceneX, y: sceneY }, rect, tol)) {
      return obj;
    }
  }
  return null;
}

export async function exportBoardAsPng(
  canvas: Canvas,
  backdrop: BackdropType,
  bgImageUrl: string | null,
  includeBackdrop: boolean,
): Promise<string> {
  const prevVpt = [...(canvas.viewportTransform ?? [1, 0, 0, 1, 0, 0])];
  const prevActive = canvas.getActiveObject();
  if (prevActive) {
    canvas.discardActiveObject();
  }
  canvas.requestRenderAll();

  const width = canvas.getWidth();
  const height = canvas.getHeight();
  const exportCanvas = document.createElement('canvas');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  exportCanvas.width = Math.round(width * dpr);
  exportCanvas.height = Math.round(height * dpr);
  const ctx = exportCanvas.getContext('2d');

  if (ctx) {
    ctx.scale(dpr, dpr);

    if (includeBackdrop && backdrop !== 'transparent') {
      if (backdrop === 'dark') {
        ctx.fillStyle = '#10161b';
        ctx.fillRect(0, 0, width, height);
      } else if (backdrop === 'lined') {
        ctx.fillStyle = '#fcfcf9';
        ctx.fillRect(0, 0, width, height);
        ctx.strokeStyle = 'rgba(59, 130, 246, 0.16)';
        ctx.lineWidth = 1;
        for (let y = 34; y < height; y += 34) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
          ctx.stroke();
        }
      } else if (backdrop === 'grid') {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(0, 0, width, height);
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.08)';
        ctx.lineWidth = 1;
        for (let x = 28; x < width; x += 28) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, height);
          ctx.stroke();
        }
        for (let y = 28; y < height; y += 28) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
          ctx.stroke();
        }
      } else if (backdrop === 'dots') {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(0, 0, width, height);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
        for (let x = 12; x < width; x += 24) {
          for (let y = 12; y < height; y += 24) {
            ctx.beginPath();
            ctx.arc(x, y, 1.15, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else {
        ctx.fillStyle = '#fbfcfd';
        ctx.fillRect(0, 0, width, height);
      }
    }

    if (includeBackdrop && bgImageUrl) {
      await new Promise<void>((resolve) => {
        const img = new window.Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          const imgRatio = img.width / img.height;
          const canvasRatio = width / height;
          let drawW = width;
          let drawH = height;
          let offsetX = 0;
          let offsetY = 0;
          if (imgRatio > canvasRatio) {
            drawH = width / imgRatio;
            offsetY = (height - drawH) / 2;
          } else {
            drawW = height * imgRatio;
            offsetX = (width - drawW) / 2;
          }
          ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
          resolve();
        };
        img.onerror = () => resolve();
        img.src = bgImageUrl;
      });
    }

    const drawingUrl = canvas.toDataURL({ format: 'png', multiplier: dpr });
    await new Promise<void>((resolve) => {
      const drawingImg = new window.Image();
      drawingImg.onload = () => {
        ctx.drawImage(drawingImg, 0, 0, width, height);
        resolve();
      };
      drawingImg.onerror = () => resolve();
      drawingImg.src = drawingUrl;
    });
  }

  canvas.setViewportTransform(prevVpt as [number, number, number, number, number, number]);
  if (prevActive) {
    canvas.setActiveObject(prevActive);
  }
  canvas.requestRenderAll();

  return exportCanvas.toDataURL('image/png');
}

export function loadStoredBoard(): StoredBoardState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredBoardState>;
    if (typeof parsed.canvasJson !== 'string') return null;
    return {
      canvasJson: parsed.canvasJson,
      backdrop: parsed.backdrop ?? 'dots',
      bgImage: typeof parsed.bgImage === 'string' ? parsed.bgImage : null,
      bgMode:
        parsed.bgMode === 'photo' || parsed.bgMode === 'webpage' || parsed.bgMode === 'sample'
          ? parsed.bgMode
          : parsed.bgImage
            ? 'photo'
            : 'none',
      bgUrl: typeof parsed.bgUrl === 'string' ? parsed.bgUrl : null,
    };
  } catch {
    return null;
  }
}

export function saveStoredBoard(state: StoredBoardState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors (e.g., very large embedded background photos)
  }
}
