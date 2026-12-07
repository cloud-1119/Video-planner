import { describe, it, expect } from 'vitest';
import { moveClips,
  placeClip, moveClip, resizeClip, snapValue, snapMove, snapThreshold,
  drawnLength, outOfRange, type TClip,
} from './ops';

const c = (id: string, trackId: string, start: number, end: number): TClip => ({ id, trackId, start, end });

describe('placeClip (placement outcomes)', () => {
  // spectra-scenario: storyboard-tracks / Placement fits the gap
  // spectra-scenario: storyboard-tracks / Placement fits the gap / placement outcomes
  const cases: Array<[string, TClip[], number, number, [number, number] | null]> = [
    ['empty track', [], 3, 180, [3, 8]],
    ['gap before next clip', [c('a', 't', 10, 20)], 7, 180, [7, 10]],
    ['gap too small', [c('a', 't', 10, 20)], 9.8, 180, null],
    ['start inside clip', [c('a', 't', 10, 20)], 12, 180, [20, 25]],
    ['near timeline end', [], 178, 180, [178, 180]],
  ];
  for (const [name, clips, start, limit, expected] of cases) {
    it(name, () => {
      const r = placeClip(clips, 't', start, limit);
      if (expected === null) {
        expect(r).toEqual({ ok: false, reason: '此位置空間不足' });
      } else {
        expect(r).toEqual({ ok: true, start: expected[0], end: expected[1] });
      }
    });
  }

  it('ignores clips on other tracks', () => {
    expect(placeClip([c('a', 'other', 0, 100)], 't', 3, 180)).toEqual({ ok: true, start: 3, end: 8 });
  });
});

describe('moveClip', () => {
  // spectra-scenario: storyboard-tracks / Move stops at a neighbour
  it('stops against the neighbour edge when dragged left', () => {
    const clips = [c('A', 't', 0, 10), c('B', 't', 20, 30)];
    expect(moveClip(clips, 'B', 't', 5, 180)).toEqual({ trackId: 't', start: 10, end: 20 });
  });
  it('stops before the next neighbour when dragged right', () => {
    const clips = [c('A', 't', 0, 10), c('B', 't', 20, 30), c('C', 't', 40, 50)];
    expect(moveClip(clips, 'B', 't', 45, 180)).toEqual({ trackId: 't', start: 30, end: 40 });
  });
  it('keeps length and clamps to timeline bounds', () => {
    const clips = [c('A', 't', 5, 15)];
    expect(moveClip(clips, 'A', 't', -4, 180)).toEqual({ trackId: 't', start: 0, end: 10 });
    expect(moveClip(clips, 'A', 't', 500, 180)).toEqual({ trackId: 't', start: 170, end: 180 });
  });
  it('touching clips are allowed', () => {
    // spectra-scenario: storyboard-tracks / Touching clips are allowed
    const clips = [c('A', 't', 0, 10), c('B', 't', 20, 30)];
    expect(moveClip(clips, 'B', 't', 10, 180)).toEqual({ trackId: 't', start: 10, end: 20 });
  });
  it('moves to another track at the requested time', () => {
    const clips = [c('A', 't1', 0, 10), c('X', 't2', 30, 40)];
    expect(moveClip(clips, 'A', 't2', 12, 180)).toEqual({ trackId: 't2', start: 12, end: 22 });
  });
  it('picks the nearest gap on another track that fits', () => {
    const clips = [c('A', 't1', 0, 10), c('X', 't2', 5, 15)];
    expect(moveClip(clips, 'A', 't2', 8, 180)).toEqual({ trackId: 't2', start: 15, end: 25 });
  });
  it('stays on the original track when the target track has no gap that fits', () => {
    const clips = [c('A', 't1', 0, 10), c('X', 't2', 0, 175)];
    // limit 180, A is 10 long, free gap on t2 is only 5 long
    expect(moveClip(clips, 'A', 't2', 20, 180)).toEqual({ trackId: 't1', start: 20, end: 30 });
  });
});

describe('resizeClip (resize limits)', () => {
  // spectra-scenario: storyboard-tracks / Resize boundaries
  // spectra-scenario: storyboard-tracks / Resize boundaries / resize limits
  const cases: Array<[string, TClip[], 'start' | 'end', number, [number, number]]> = [
    ['right edge free', [c('X', 't', 10, 20)], 'end', 25, [10, 25]],
    ['right edge blocked', [c('X', 't', 10, 20), c('N', 't', 22, 30)], 'end', 25, [10, 22]],
    ['left edge blocked', [c('X', 't', 10, 20), c('N', 't', 4, 8)], 'start', 2, [8, 20]],
    ['left edge min length', [c('X', 't', 10, 20)], 'start', 19.8, [19.5, 20]],
    ['left edge to negative', [c('X', 't', 10, 20)], 'start', -3, [0, 20]],
  ];
  for (const [name, clips, edge, t, [s, e]] of cases) {
    it(name, () => {
      const r = resizeClip(clips, 'X', edge, t, 180);
      expect(r).toEqual({ start: s, end: e });
    });
  }
  it('right edge stops at the timeline length and at the minimum length', () => {
    expect(resizeClip([c('X', 't', 170, 175)], 'X', 'end', 999, 180)).toEqual({ start: 170, end: 180 });
    expect(resizeClip([c('X', 't', 10, 20)], 'X', 'end', 10.1, 180)).toEqual({ start: 10, end: 10.5 });
  });
});

describe('snapping', () => {
  const targets = [0, 32, 50];
  it('threshold is 8 screen pixels in seconds', () => {
    expect(snapThreshold(100)).toBeCloseTo(0.08, 10);
    expect(snapThreshold(400)).toBeCloseTo(0.02, 10);
  });
  // spectra-scenario: storyboard-tracks / Snap to the playhead
  it('snaps to the playhead within 8px', () => {
    expect(snapValue(32.05, targets, snapThreshold(100))).toBe(32);
  });
  // spectra-scenario: storyboard-tracks / Alt disables snapping
  it('Alt (disabled) keeps the raw value', () => {
    expect(snapValue(32.05, targets, snapThreshold(100), true)).toBe(32.05);
  });
  it('does not snap outside the threshold', () => {
    expect(snapValue(32.2, targets, snapThreshold(100))).toBe(32.2);
  });
  it('snapMove snaps whichever edge is closer, keeping length', () => {
    // start edge near 32 → start becomes 32
    expect(snapMove(32.04, 10, targets, 0.08)).toBeCloseTo(32, 10);
    // end edge (start+10) near 50 → start becomes 40
    expect(snapMove(40.03, 10, targets, 0.08)).toBeCloseTo(40, 10);
    expect(snapMove(40.03, 10, targets, 0.08, true)).toBe(40.03);
  });
});

describe('timeline length', () => {
  // spectra-scenario: audio-timeline / Shorter audio replaces longer audio
  it('uses audio duration, 180 without audio, and extends for clips', () => {
    expect(drawnLength(222.5, [])).toBe(222.5);
    expect(drawnLength(null, [])).toBe(180);
    expect(drawnLength(150, [c('a', 't', 190, 200)])).toBe(200);
    expect(outOfRange(150, [c('a', 't', 190, 200)])).toEqual({ from: 150, to: 200 });
    expect(outOfRange(150, [c('a', 't', 10, 20)])).toBeNull();
    expect(outOfRange(null, [c('a', 't', 170, 200)])).toEqual({ from: 180, to: 200 });
  });
});

describe('moveClips', () => {
  const tracks = ['t1', 't2', 't3'];
  const clips = [
    { id: 'A', trackId: 't1', start: 0, end: 5 },
    { id: 'B', trackId: 't1', start: 20, end: 25 },
    { id: 'C', trackId: 't2', start: 20, end: 25 },
  ];
  const at = (r: ReturnType<typeof moveClips>) => r.map((m) => [m.id, m.trackId, m.start, m.end]);

  // spectra-scenario: storyboard-tracks / Group stops together
  it('stops the whole group when one member meets a neighbour', () => {
    expect(at(moveClips(clips, ['B', 'C'], tracks, -18, 0, 180))).toEqual([['B', 't1', 5, 10], ['C', 't2', 5, 10]]);
  });

  it('moves every member by the same track offset', () => {
    expect(at(moveClips(clips, ['B', 'C'], tracks, 5, 1, 180))).toEqual([['B', 't2', 25, 30], ['C', 't3', 25, 30]]);
  });

  it('stays on the original tracks when a member would leave the track list', () => {
    expect(at(moveClips(clips, ['B', 'C'], tracks, 5, -1, 180))).toEqual([['B', 't1', 25, 30], ['C', 't2', 25, 30]]);
  });

  it('on another track takes the nearest time free for every member', () => {
    const busy = [...clips, { id: 'D', trackId: 't3', start: 18, end: 30 }];
    expect(at(moveClips(busy, ['B', 'C'], tracks, 0, 1, 180))).toEqual([['B', 't2', 13, 18], ['C', 't3', 13, 18]]);
  });

  it('keeps the group inside 0 and the timeline length', () => {
    expect(at(moveClips(clips, ['C'], tracks, -100, 0, 180))).toEqual([['C', 't2', 0, 5]]);
    expect(at(moveClips(clips, ['B', 'C'], tracks, 500, 0, 180))).toEqual([['B', 't1', 175, 180], ['C', 't2', 175, 180]]);
  });
});
