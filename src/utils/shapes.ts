import type { ShapeType } from '../types/board';
import { clampZoom } from './color';

export interface ShapeDescriptor {
  type: ShapeType;
  label: string;
  is3D?: boolean;
  /** Preview path or primitive hint for crisp SVG rendering inside the picker */
  svgPath?: string;
}

export const SHAPE_PATHS = {
  cube: 'M 26 0 L 96 0 L 70 26 L 0 26 Z M 0 26 L 0 96 L 70 96 L 70 26 M 96 0 L 96 70 L 70 96',
  cylinder:
    'M 0 18 A 36 12 0 0 0 72 18 A 36 12 0 0 0 0 18 M 0 18 L 0 92 A 36 12 0 0 0 72 92 L 72 18',
  cone: 'M 38 0 L 0 86 A 38 15 0 0 0 76 86 Z',
} as const;

export const SHAPE_FILL_PATHS = {
  cube: 'M 26 0 L 96 0 L 96 70 L 70 96 L 0 96 L 0 26 Z',
  cylinder: 'M 0 18 A 36 12 0 0 1 72 18 L 72 92 A 36 12 0 0 1 0 92 Z',
  cone: 'M 38 0 L 0 86 A 38 15 0 0 0 76 86 Z',
} as const;

export const SHAPE_DESCRIPTORS: ShapeDescriptor[] = [
  { type: 'rect', label: 'Rectangle' },
  { type: 'circle', label: 'Circle' },
  { type: 'oval', label: 'Oval' },
  { type: 'triangle', label: 'Triangle' },
  { type: 'line', label: 'Line' },
  { type: 'cube', label: 'Cube', is3D: true, svgPath: SHAPE_PATHS.cube },
  { type: 'cylinder', label: 'Cylinder', is3D: true, svgPath: SHAPE_PATHS.cylinder },
  { type: 'cone', label: 'Cone', is3D: true, svgPath: SHAPE_PATHS.cone },
];

export interface Point2D {
  x: number;
  y: number;
}

export function screenToScenePoint(
  screenX: number,
  screenY: number,
  viewportTransform: readonly number[],
): Point2D {
  const scaleX = viewportTransform[0] || 1;
  const scaleY = viewportTransform[3] || 1;
  const translateX = viewportTransform[4] || 0;
  const translateY = viewportTransform[5] || 0;
  return {
    x: (screenX - translateX) / scaleX,
    y: (screenY - translateY) / scaleY,
  };
}

export function distanceBetweenPoints(a: Point2D, b: Point2D): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

export function midpointBetweenPoints(a: Point2D, b: Point2D): Point2D {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

export function computePinchZoom(
  initialZoom: number,
  initialDistance: number,
  currentDistance: number,
): number {
  if (initialDistance <= 1 || currentDistance <= 0) {
    return clampZoom(initialZoom);
  }
  return clampZoom(initialZoom * (currentDistance / initialDistance));
}

export function isPointNearBox(
  point: Point2D,
  box: { left: number; top: number; width: number; height: number },
  tolerance: number,
): boolean {
  const minX = box.left - tolerance;
  const maxX = box.left + box.width + tolerance;
  const minY = box.top - tolerance;
  const maxY = box.top + box.height + tolerance;
  return point.x >= minX && point.x <= maxX && point.y >= minY && point.y <= maxY;
}
