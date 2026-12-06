import { describe, it, expect } from 'vitest';
import { formatTime } from './timeFormat';

describe('formatTime', () => {
  // spectra-scenario: audio-timeline / Seek by clicking the ruler
  it('formats seconds as mm:ss.mmm', () => {
    expect(formatTime(32.4)).toBe('00:32.400');
    expect(formatTime(222.5)).toBe('03:42.500');
    expect(formatTime(0)).toBe('00:00.000');
    expect(formatTime(62.0005)).toBe('01:02.001');
  });
  it('clamps negatives to zero', () => {
    expect(formatTime(-3)).toBe('00:00.000');
  });
});
