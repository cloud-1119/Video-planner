import { describe, it, expect } from 'vitest';
import { computeDrag, type DragInput } from './clipDrag';

const clips = [
  { id: 'A', trackId: 't1', start: 0, end: 10 },
  { id: 'B', trackId: 't1', start: 20, end: 30 },
  { id: 'X', trackId: 't2', start: 40, end: 50 },
];
const base: DragInput = {
  kind: 'move', clips, clipId: 'B', dxPx: 0, targetTrackId: 't1', pixelsPerSecond: 100,
  playhead: 100, timelineLimit: 180, alt: false,
};

describe('computeDrag', () => {
  // spectra-scenario: storyboard-tracks / Move stops at a neighbour
  it('move: converts pixels to seconds and stops against the neighbour', () => {
    // drag B left by 15 s = 1500 px
    expect(computeDrag({ ...base, dxPx: -1500, alt: true })).toEqual({ trackId: 't1', start: 10, end: 20 });
  });

  it('move: keeps length and switches track', () => {
    const r = computeDrag({ ...base, dxPx: 500, targetTrackId: 't2', alt: true });
    expect(r.trackId).toBe('t2');
    expect(r.end - r.start).toBe(10);
  });

  // spectra-scenario: storyboard-tracks / Snap to the playhead
  it('resize end: snaps to the playhead within 8 px', () => {
    // B end 30 -> dragged to 32.05 (dx = 205 px); playhead at 32
    const r = computeDrag({ ...base, kind: 'resize-end', dxPx: 205, playhead: 32 });
    expect(r).toEqual({ trackId: 't1', start: 20, end: 32 });
  });

  // spectra-scenario: storyboard-tracks / Alt disables snapping
  it('resize end: Alt keeps the raw time', () => {
    const r = computeDrag({ ...base, kind: 'resize-end', dxPx: 205, playhead: 32, alt: true });
    expect(r.end).toBe(32.05);
  });

  it('resize start: snaps to the neighbour edge and respects the neighbour limit', () => {
    // B start 20 -> drag to 10.04 (dx -996 px) snaps to neighbour end 10
    expect(computeDrag({ ...base, kind: 'resize-start', dxPx: -996 })).toEqual({ trackId: 't1', start: 10, end: 30 });
    // far beyond the neighbour stops at 10
    expect(computeDrag({ ...base, kind: 'resize-start', dxPx: -5000 })).toEqual({ trackId: 't1', start: 10, end: 30 });
  });

  it('snapping does not apply beyond 8 px', () => {
    // 10 px away from playhead at 100 px/s => not snapped
    const r = computeDrag({ ...base, kind: 'resize-end', dxPx: 1000 + 10, playhead: 40 });
    expect(r.end).toBeCloseTo(40.1, 6);
  });
});

import { exceedsDragThreshold } from './clipDrag';

describe('exceedsDragThreshold', () => {
  // spectra-scenario: storyboard-tracks / Move a clip (vertical-only drag to another track)
  it('counts vertical movement, so a pure vertical drag can start a cross-track move', () => {
    expect(exceedsDragThreshold(0, 10)).toBe(true);
    expect(exceedsDragThreshold(10, 0)).toBe(true);
    expect(exceedsDragThreshold(0, -10)).toBe(true);
    expect(exceedsDragThreshold(1, 1)).toBe(false);
    expect(exceedsDragThreshold(0, 0)).toBe(false);
  });
});
