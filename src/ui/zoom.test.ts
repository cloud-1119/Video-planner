import { describe, it, expect } from 'vitest';
import { zoomAt, MIN_PPS, MAX_PPS } from './zoom';

describe('zoomAt', () => {
  // spectra-scenario: audio-timeline / Zoom keeps the pointer time fixed
  it('keeps the time under the pointer fixed while zooming in', () => {
    const view = { pps: 40, scrollLeft: 2000 }; // pointer over 60 s => x = 60*40 - 2000 = 400
    const pointerX = 400;
    const out = zoomAt(view, pointerX, 1.5);
    expect(out.pps).toBe(60);
    expect((out.scrollLeft + pointerX) / out.pps).toBeCloseTo(60, 6);
  });

  it('caps at 400 pixels per second and floors at 10', () => {
    expect(zoomAt({ pps: 300, scrollLeft: 0 }, 100, 5).pps).toBe(MAX_PPS);
    expect(MAX_PPS).toBe(400);
    expect(zoomAt({ pps: 12, scrollLeft: 0 }, 100, 0.1).pps).toBe(MIN_PPS);
    expect(MIN_PPS).toBe(10);
  });

  it('never scrolls to a negative position', () => {
    const out = zoomAt({ pps: 100, scrollLeft: 0 }, 50, 0.5);
    expect(out.scrollLeft).toBeGreaterThanOrEqual(0);
  });

  it('is a no-op once the limit is reached', () => {
    const out = zoomAt({ pps: 400, scrollLeft: 123 }, 80, 2);
    expect(out).toEqual({ pps: 400, scrollLeft: 123 });
  });
});
