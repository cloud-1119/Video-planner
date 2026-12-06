import { describe, it, expect } from 'vitest';
import { computePeaks, peaksForRange } from './peaks';

describe('computePeaks', () => {
  // spectra-scenario: audio-timeline / Peaks of a known signal
  // spectra-scenario: audio-timeline / Peaks of a known signal / two buckets
  it('returns min/max per bucket', () => {
    const ch = [0, 0.5, -0.25, 1, -1, 0.1];
    expect(computePeaks([ch], 2)).toEqual([
      { min: -0.25, max: 0.5 },
      { min: -1, max: 1 },
    ]);
  });

  it('takes the min and max across all channels', () => {
    expect(computePeaks([[0.1, 0.2], [-0.5, 0.9]], 1)).toEqual([{ min: -0.5, max: 0.9 }]);
  });

  it('is deterministic and handles empty input', () => {
    expect(computePeaks([], 3)).toEqual([{ min: 0, max: 0 }, { min: 0, max: 0 }, { min: 0, max: 0 }]);
    expect(computePeaks([[1, -1]], 2)).toEqual(computePeaks([[1, -1]], 2));
  });
});

describe('peaksForRange', () => {
  it('aggregates base buckets covering a time range', () => {
    const base = [{ min: -1, max: 1 }, { min: -0.2, max: 0.2 }, { min: -0.5, max: 0.4 }, { min: 0, max: 0 }];
    expect(peaksForRange(base, 4, 1, 3)).toEqual({ min: -0.5, max: 0.4 });
    expect(peaksForRange(base, 4, 10, 11)).toBeNull();
  });
});
