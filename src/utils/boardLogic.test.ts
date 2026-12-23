import test from 'node:test';
import assert from 'node:assert/strict';
import { canRedo, canUndo, createHistory, pushHistory, stepRedo, stepUndo } from './history';
import { clampZoom, getDefaultTextColor, getStickyTextColor, hexToRgba, normalizeHexColor } from './color';
import {
  SHAPE_DESCRIPTORS,
  computePinchZoom,
  distanceBetweenPoints,
  isPointNearBox,
  midpointBetweenPoints,
  screenToScenePoint,
} from './shapes';

test('history push, undo, redo, and branching work deterministically', () => {
  let h = createHistory('blank', 5);
  assert.equal(canUndo(h), false);
  assert.equal(canRedo(h), false);

  h = pushHistory(h, 's1');
  h = pushHistory(h, 's1'); // deduplicated
  assert.equal(h.entries.length, 2);

  h = pushHistory(h, 's2');
  assert.equal(canUndo(h), true);
  assert.equal(canRedo(h), false);

  const u1 = stepUndo(h);
  assert.equal(u1.snapshot, 's1');
  assert.equal(canRedo(u1.state), true);

  // Branching discards redo tail
  const branched = pushHistory(u1.state, 's3');
  assert.deepEqual(branched.entries, ['blank', 's1', 's3']);
  assert.equal(canRedo(branched), false);

  const u2 = stepUndo(branched);
  assert.equal(u2.snapshot, 's1');
  const r1 = stepRedo(u2.state);
  assert.equal(r1.snapshot, 's3');
});

test('history enforces maxSize cap and drops oldest entries', () => {
  let h = createHistory('0', 3);
  h = pushHistory(h, '1');
  h = pushHistory(h, '2');
  h = pushHistory(h, '3');
  assert.deepEqual(h.entries, ['1', '2', '3']);
  assert.equal(h.index, 2);
});

test('color normalization, rgba conversion, and contrast helpers', () => {
  assert.equal(normalizeHexColor('#0AF'), '#00aaff');
  assert.equal(normalizeHexColor('ff4757'), '#ff4757');
  assert.equal(normalizeHexColor('invalid', '#123456'), '#123456');

  assert.equal(hexToRgba('#f1c40f', 0.4), 'rgba(241, 196, 15, 0.4)');
  assert.equal(hexToRgba('#000', 2), 'rgba(0, 0, 0, 1)');
  assert.equal(hexToRgba('#fff', -1), 'rgba(255, 255, 255, 0)');

  assert.equal(getDefaultTextColor('dark'), '#f3f6f9');
  assert.equal(getDefaultTextColor('dots'), '#111827');

  assert.equal(getStickyTextColor('#fde047'), '#1f2937');
  assert.equal(getStickyTextColor('#111827'), '#f8fafc');
});

test('zoom clamping and pinch zoom calculation respect bounds', () => {
  assert.equal(clampZoom(0.1), 0.25);
  assert.equal(clampZoom(8), 4);
  assert.equal(clampZoom(1.567), 1.57);
  assert.equal(clampZoom(Number.NaN), 1);

  assert.equal(computePinchZoom(1, 100, 200), 2);
  assert.equal(computePinchZoom(2, 100, 400), 4); // clamped
  assert.equal(computePinchZoom(1, 0, 100), 1); // safe against zero distance
});

test('shape catalog includes all 8 shapes including 3D solids', () => {
  const types = SHAPE_DESCRIPTORS.map((s) => s.type);
  assert.deepEqual(types, ['rect', 'circle', 'oval', 'triangle', 'line', 'cube', 'cylinder', 'cone']);
  assert.equal(SHAPE_DESCRIPTORS.filter((s) => s.is3D).length, 3);
});

test('coordinate transform and touch eraser hit tolerance', () => {
  const scene = screenToScenePoint(250, 150, [2, 0, 0, 2, 50, -50]);
  assert.deepEqual(scene, { x: 100, y: 100 });

  assert.equal(distanceBetweenPoints({ x: 0, y: 0 }, { x: 3, y: 4 }), 5);
  assert.deepEqual(midpointBetweenPoints({ x: 10, y: 20 }, { x: 30, y: 40 }), { x: 20, y: 30 });

  const box = { left: 100, top: 100, width: 40, height: 2 };
  assert.equal(isPointNearBox({ x: 120, y: 118 }, box, 20), true);
  assert.equal(isPointNearBox({ x: 120, y: 130 }, box, 20), false);
});
