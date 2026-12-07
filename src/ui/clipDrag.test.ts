import { MemoryStorage } from '../storage/memoryStorage';
import { createProject } from '../app/projectCommands';
import { createFromTemplate } from '../app/storyboardCommands';
import { createTimeline } from './timeline';
import { attachClipInteractions } from './clipInteractions';
import { describe, it, expect, vi } from 'vitest';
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

describe('Alt while dragging a clip', () => {
  const editor = { isDirty: () => false, currentClipId: () => null, saveIfDirty: async () => null };
  async function setup() {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    HTMLElement.prototype.setPointerCapture = () => {};
    document.elementFromPoint = () => null;
    const r = await createProject(new MemoryStorage(), 't');
    if (!r.ok) throw new Error(r.error);
    const store = r.store;
    await createFromTemplate(store, { trackId: store.state.project.tracks[0].id, start: 10 });
    store.patch({ playhead: 32, pixelsPerSecond: 100 });
    const tl = createTimeline(store, {
      seek: () => {}, confirmDeleteTrack: () => true, promptTrackName: () => null,
      addTrack: () => {}, deleteTrack: () => {}, renameTrack: () => {},
      afterRender: (api) => attachClipInteractions(api, store, { openClip: () => {}, editor }),
    });
    tl.render();
    const el = () => tl.content.querySelector<HTMLElement>('.clip')!;
    const fire = (t: EventTarget, type: string, dx: number, altKey: boolean) =>
      t.dispatchEvent(new MouseEvent(type, { bubbles: true, button: 0, clientX: 600 + dx, altKey }));
    const settle = () => new Promise((res) => setTimeout(res, 20));
    const spans = () => store.state.project.clips.map((c) => [c.start, c.end]);
    return { store, tl, el, fire, settle, spans };
  }
  // 100 px/s: +2205 px puts the 10 s start at 32.05 s, 5 px from the playhead
  const NEAR_PLAYHEAD = 2205;

  it('held at press time copies, with a preview that follows the pointer and still snaps', async () => {
    const { tl, el, fire, settle, spans } = await setup();
    const original = el();
    fire(original, 'pointerdown', 0, true);
    fire(document, 'pointermove', NEAR_PLAYHEAD, true);
    const ghost = tl.content.querySelector<HTMLElement>('.clip--ghost')!;
    expect(ghost.style.left).toBe('3200px');
    expect(original.style.left).toBe('1000px');
    expect(spans()).toEqual([[10, 15]]);
    fire(document, 'pointerup', NEAR_PLAYHEAD, true);
    await settle();
    expect(spans()).toEqual([[10, 15], [32, 37]]);
  });

  it('a cancelled copy drag creates nothing', async () => {
    const { tl, el, fire, settle, spans } = await setup();
    fire(el(), 'pointerdown', 0, true);
    fire(document, 'pointermove', 1000, true);
    fire(document, 'pointercancel', 1000, true);
    await settle();
    expect(spans()).toEqual([[10, 15]]);
    expect(tl.content.querySelector('.clip--ghost')).toBeNull();
  });

  it('pressed after a move has started turns snapping off', async () => {
    const { el, fire, spans } = await setup();
    fire(el(), 'pointerdown', 0, false);
    fire(document, 'pointermove', NEAR_PLAYHEAD, true);
    fire(document, 'pointerup', NEAR_PLAYHEAD, true);
    expect(spans()).toEqual([[32.05, 37.05]]);
  });

  it('on an edge resizes without copying or snapping', async () => {
    const { el, fire, spans } = await setup();
    // the end edge is at 15 s: +1705 px puts it at 32.05 s
    fire(el().querySelector('[data-edge="end"]')!, 'pointerdown', 0, true);
    fire(document, 'pointermove', 1705, true);
    fire(document, 'pointerup', 1705, true);
    expect(spans()).toEqual([[10, 32.05]]);
  });
});
