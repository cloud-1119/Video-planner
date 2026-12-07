import { describe, it, expect, beforeEach, vi } from 'vitest';
import { MemoryStorage } from '../storage/memoryStorage';
import { createProject } from '../app/projectCommands';
import { addTrack, createFromTemplate } from '../app/storyboardCommands';
import { createTimeline } from './timeline';
import { attachClipInteractions } from './clipInteractions';
import { clipsInMarquee, toggleId } from './marquee';

const editor = { isDirty: () => false, currentClipId: () => null, saveIfDirty: async () => null };

const lanes = [{ trackId: 'a', top: 0, bottom: 64 }, { trackId: 'b', top: 64, bottom: 128 }];
const clips = [
  { id: 'S01', trackId: 'a', start: 10, end: 15 },
  { id: 'S02', trackId: 'b', start: 12, end: 17 },
  { id: 'S03', trackId: 'a', start: 30, end: 35 },
];

describe('clipsInMarquee', () => {
  // spectra-scenario: storyboard-tracks / Select across tracks
  it('selects every touched clip across tracks, whichever way the rectangle was drawn', () => {
    expect(clipsInMarquee(clips, lanes, { t0: 8, y0: 10, t1: 13, y1: 100 })).toEqual(['S01', 'S02']);
    expect(clipsInMarquee(clips, lanes, { t0: 13, y0: 100, t1: 8, y1: 10 })).toEqual(['S01', 'S02']);
  });
  it('ignores tracks and times the rectangle does not reach', () => {
    expect(clipsInMarquee(clips, lanes, { t0: 8, y0: 10, t1: 13, y1: 50 })).toEqual(['S01']);
    expect(clipsInMarquee(clips, lanes, { t0: 18, y0: 0, t1: 29, y1: 128 })).toEqual([]);
  });
});

describe('toggleId', () => {
  // spectra-scenario: storyboard-tracks / Ctrl click toggles
  it('adds an unselected id and removes a selected one', () => {
    expect(toggleId(toggleId(['S01'], 'S02'), 'S01')).toEqual(['S02']);
  });
});

describe('selection on the timeline', () => {
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    HTMLElement.prototype.setPointerCapture = () => {};
  });

  async function setup() {
    const r = await createProject(new MemoryStorage(), 't');
    if (!r.ok) throw new Error(r.error);
    const store = r.store;
    const second = addTrack(store);
    await createFromTemplate(store, { trackId: store.state.project.tracks[0].id, start: 10 });
    await createFromTemplate(store, { trackId: second, start: 12 });
    store.patch({ selectedClipIds: [] });
    const tl = createTimeline(store, {
      seek: () => {}, confirmDeleteTrack: () => true, promptTrackName: () => null,
      addTrack: () => {}, deleteTrack: () => {}, renameTrack: () => {},
      afterRender: (api) => {
        api.content.querySelectorAll<HTMLElement>('.lane--track').forEach((lane, i) => {
          lane.getBoundingClientRect = () => ({ top: i * 64, bottom: i * 64 + 64 }) as DOMRect;
        });
        attachClipInteractions(api, store, { openClip: () => {}, editor });
      },
    });
    tl.render();
    const [a, b] = store.state.project.clips.map((c) => c.id);
    const clipEl = (id: string) => tl.content.querySelector<HTMLElement>(`[data-clip-id="${id}"]`)!;
    const lane = () => tl.content.querySelector<HTMLElement>('.lane--track')!;
    // 40 px/s and a 128 px track header: x of a time
    const x = (t: number) => 128 + t * 40;
    const fire = (el: EventTarget, type: string, init: MouseEventInit) =>
      el.dispatchEvent(new MouseEvent(type, { bubbles: true, button: 0, ...init }));
    return { store, a, b, clipEl, lane, x, fire };
  }

  // spectra-scenario: storyboard-tracks / Select across tracks
  it('drags a rectangle from empty space, and a click on empty space clears it', async () => {
    const { store, a, b, clipEl, lane, x, fire } = await setup();
    fire(lane(), 'pointerdown', { clientX: x(8), clientY: 10 });
    fire(document, 'pointermove', { clientX: x(13), clientY: 100 });
    fire(document, 'pointerup', { clientX: x(13), clientY: 100 });
    expect(store.state.selectedClipIds).toEqual([a, b]);
    expect(clipEl(b).classList.contains('clip--selected')).toBe(true);
    expect(document.querySelector('.marquee')).toBeNull();
    fire(lane(), 'pointerdown', { clientX: x(2), clientY: 10 });
    fire(document, 'pointerup', { clientX: x(2), clientY: 10 });
    expect(store.state.selectedClipIds).toEqual([]);
  });

  it('keeps the rectangle on screen when playback re-renders the timeline mid-drag', async () => {
    const { store, lane, x, fire } = await setup();
    fire(lane(), 'pointerdown', { clientX: x(8), clientY: 10 });
    fire(document, 'pointermove', { clientX: x(13), clientY: 100 });
    store.patch({ playhead: 1 });
    fire(document, 'pointermove', { clientX: x(14), clientY: 100 });
    expect(lane().closest('.tl-content')!.querySelector('.marquee')).not.toBeNull();
    fire(document, 'pointerup', { clientX: x(14), clientY: 100 });
  });

  it('clicking one of several selected clips makes its track the current one', async () => {
    const { store, a, b, clipEl, fire } = await setup();
    const [first, second] = store.state.project.tracks.map((t) => t.id);
    store.patch({ selectedClipIds: [a, b], selectedTrackId: first });
    fire(clipEl(b), 'pointerdown', {});
    fire(document, 'pointerup', {});
    expect(store.state.selectedTrackId).toBe(second);
    const current = [...clipEl(b).closest('.tl-content')!.querySelectorAll('.row--selected .row__head')];
    expect(current.map((h) => (h as HTMLElement).dataset.trackId)).toEqual([second]);
  });

  it('takes focus out of a text field, so the next Delete reaches the clips', async () => {
    const { lane, x, fire } = await setup();
    const field = document.createElement('textarea');
    document.body.append(field);
    field.focus();
    fire(lane(), 'pointerdown', { clientX: x(2), clientY: 10 });
    fire(document, 'pointerup', { clientX: x(2), clientY: 10 });
    expect(document.activeElement).not.toBe(field);
    field.remove();
  });

  it('Ctrl click toggles, and a plain click on one of several keeps only that one', async () => {
    const { store, a, b, clipEl, fire } = await setup();
    const click = (id: string, init: MouseEventInit = {}) => {
      fire(clipEl(id), 'pointerdown', init);
      fire(document, 'pointerup', init);
    };
    click(a);
    click(b, { ctrlKey: true });
    expect(store.state.selectedClipIds).toEqual([a, b]);
    click(a);
    expect(store.state.selectedClipIds).toEqual([a]);
    click(b, { ctrlKey: true });
    click(a, { ctrlKey: true });
    expect(store.state.selectedClipIds).toEqual([b]);
  });
});

describe('dragging a selection', () => {
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    HTMLElement.prototype.setPointerCapture = () => {};
    document.elementFromPoint = () => null;
  });

  async function setup() {
    const r = await createProject(new MemoryStorage(), 't');
    if (!r.ok) throw new Error(r.error);
    const store = r.store;
    const trackId = store.state.project.tracks[0].id;
    await createFromTemplate(store, { trackId, start: 10 });
    await createFromTemplate(store, { trackId, start: 20 });
    const ids = store.state.project.clips.map((c) => c.id);
    store.patch({ selectedClipIds: ids });
    const tl = createTimeline(store, {
      seek: () => {}, confirmDeleteTrack: () => true, promptTrackName: () => null,
      addTrack: () => {}, deleteTrack: () => {}, renameTrack: () => {},
      afterRender: (api) => attachClipInteractions(api, store, { openClip: () => {}, editor }),
    });
    tl.render();
    const drag = (target: Element, dx: number) => {
      target.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0, clientX: 600 }));
      document.dispatchEvent(new MouseEvent('pointermove', { bubbles: true, clientX: 600 + dx }));
      document.dispatchEvent(new MouseEvent('pointerup', { bubbles: true, clientX: 600 + dx }));
    };
    const el = () => tl.content.querySelector<HTMLElement>(`[data-clip-id="${ids[0]}"]`)!;
    const starts = () => store.state.project.clips.map((c) => c.start);
    return { store, el, drag, starts };
  }

  it('moves all selected clips in one undo step', async () => {
    const { store, el, drag, starts } = await setup();
    drag(el(), 400); // 10 s at 40 px/s
    expect(starts()).toEqual([20, 30]);
    store.undo();
    expect(starts()).toEqual([10, 20]);
  });

  it('a drag that ends where it started leaves the project saved', async () => {
    const { store, el } = await setup();
    store.patch({ unsaved: false });
    const target = el();
    const at = (t: EventTarget, type: string, clientX: number) =>
      t.dispatchEvent(new MouseEvent(type, { bubbles: true, button: 0, clientX }));
    at(target, 'pointerdown', 600);
    at(document, 'pointermove', 700);
    at(document, 'pointermove', 600);
    at(document, 'pointerup', 600);
    expect(store.state.unsaved).toBe(false);
  });

  it('an edge drag resizes only the grabbed clip', async () => {
    const { store, el, drag } = await setup();
    drag(el().querySelector('[data-edge="end"]')!, 80);
    expect(store.state.project.clips.map((c) => c.end)).toEqual([17, 25]);
    expect(store.state.selectedClipIds).toHaveLength(1);
  });
});
