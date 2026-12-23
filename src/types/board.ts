export type ToolType = 'select' | 'pan' | 'interact' | 'pen' | 'highlighter' | 'eraser';

export type SheetType = 'none' | 'pen' | 'highlighter' | 'shapes' | 'add' | 'board';

export type BackgroundMode = 'none' | 'photo' | 'webpage' | 'sample';

export type ShapeType =
  | 'rect'
  | 'circle'
  | 'oval'
  | 'triangle'
  | 'line'
  | 'cube'
  | 'cylinder'
  | 'cone';

export type BackdropType = 'dots' | 'paper' | 'grid' | 'lined' | 'dark' | 'transparent';

export interface PenSettings {
  color: string;
  size: number;
  opacity: number;
}

export interface HighlighterSettings {
  color: string;
  size: number;
  opacity: number;
}

export interface ShapeSettings {
  type: ShapeType;
  strokeColor: string;
  strokeWidth: number;
  enableFill: boolean;
  fillColor: string;
}

export interface SelectionInfo {
  count: number;
  kind: 'none' | 'text' | 'sticky' | 'shape' | 'path' | 'image' | 'group';
  color: string;
  hasFill: boolean;
  hasStroke: boolean;
}

export interface ToastState {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}
