import { describe, it, expect } from 'vitest';
import { frameAt, barBeatAt } from './timing';
import { DEFAULT_SETTINGS } from '../model/settings';

describe('frame and bar positions', () => {
  const main = { ...DEFAULT_SETTINGS, fps: 30, bpm: 120, beatsPerBar: 4, firstBeat: 0.5 };
  // spectra-scenario: ai-script-export / Frame and bar positions
  // spectra-scenario: ai-script-export / Frame and bar positions / fps 30, 120 BPM, 4 beats per bar, first beat 0.5 s
  const rows: Array<[number, number, string | null]> = [
    [0, 0, null], [0.2, 6, null], [0.5, 15, '1.1'], [12.4, 372, '6.4'], [31, 930, '16.2'], [40, 1200, '20.4'],
  ];
  for (const [t, frame, bar] of rows) {
    it(`t=${t}`, () => {
      expect(frameAt(t, main.fps)).toBe(frame);
      expect(barBeatAt(t, main)).toBe(bar);
    });
  }

  // spectra-scenario: ai-script-export / Frame and bar positions / other settings
  it('3 beats per bar at 90 BPM', () => {
    const s = { ...DEFAULT_SETTINGS, fps: 24, bpm: 90, beatsPerBar: 3 };
    expect(frameAt(10, s.fps)).toBe(240);
    expect(barBeatAt(10, s)).toBe('6.1');
  });
  it('no BPM', () => {
    expect(frameAt(12.4, 30)).toBe(372);
    expect(barBeatAt(12.4, DEFAULT_SETTINGS)).toBeNull();
  });
});
