import type { BackdropType } from '../types/board';

export const QUICK_INK_COLORS = [
  '#00d2ff',
  '#111827',
  '#f5f6fa',
  '#ff4757',
  '#f1c40f',
  '#10b981',
  '#8b5cf6',
  '#f97316',
] as const;

export const HIGHLIGHTER_COLORS = [
  '#f1c40f',
  '#00d2ff',
  '#4ade80',
  '#fb7185',
  '#c084fc',
  '#fb923c',
] as const;

export const STICKY_COLORS = [
  { name: 'Amber', bg: '#fde047', text: '#1f2937' },
  { name: 'Sky', bg: '#bae6fd', text: '#0c4a6e' },
  { name: 'Mint', bg: '#bbf7d0', text: '#14532d' },
  { name: 'Rose', bg: '#fecdd3', text: '#881337' },
  { name: 'Lavender', bg: '#e9d5ff', text: '#4c1d95' },
] as const;

export const MIN_ZOOM = 0.25;
export const MAX_ZOOM = 4;

export function normalizeHexColor(input: string, fallback = '#00d2ff'): string {
  const trimmed = input.trim();
  const shortMatch = /^#?([0-9a-fA-F]{3})$/.exec(trimmed);
  if (shortMatch) {
    const [r, g, b] = shortMatch[1].split('');
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  const fullMatch = /^#?([0-9a-fA-F]{6})$/.exec(trimmed);
  if (fullMatch) {
    return `#${fullMatch[1].toLowerCase()}`;
  }
  return fallback.toLowerCase();
}

export function hexToRgba(hex: string, alpha: number): string {
  const normalized = normalizeHexColor(hex, '#000000');
  const clamped = Math.max(0, Math.min(1, Number.isFinite(alpha) ? alpha : 1));
  const r = parseInt(normalized.slice(1, 3), 16);
  const g = parseInt(normalized.slice(3, 5), 16);
  const b = parseInt(normalized.slice(5, 7), 16);
  const roundedAlpha = Math.round(clamped * 100) / 100;
  return `rgba(${r}, ${g}, ${b}, ${roundedAlpha})`;
}

export function isDarkBackdrop(backdrop: BackdropType): boolean {
  return backdrop === 'dark';
}

export function getDefaultTextColor(backdrop: BackdropType): string {
  return isDarkBackdrop(backdrop) ? '#f3f6f9' : '#111827';
}

export function clampZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) return 1;
  return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round(zoom * 100) / 100));
}

export function getStickyTextColor(bgHex: string): string {
  const match = STICKY_COLORS.find((s) => s.bg.toLowerCase() === bgHex.toLowerCase());
  if (match) return match.text;
  const normalized = normalizeHexColor(bgHex, '#fde047');
  const r = parseInt(normalized.slice(1, 3), 16);
  const g = parseInt(normalized.slice(3, 5), 16);
  const b = parseInt(normalized.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.58 ? '#111827' : '#f8fafc';
}
