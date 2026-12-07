import { describe, it, expect, beforeEach, vi } from 'vitest';
import { MemoryStorage } from '../storage/memoryStorage';
import { createProject } from '../app/projectCommands';
import { addTrack, createFromTemplate } from '../app/storyboardCommands';
import { createTimeline, type TimelineHooks } from './timeline';
import { onAltRelease } from './keys';

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
});

function hooks(over: Partial<TimelineHooks> = {}): TimelineHooks {
  return {
    seek: () => {},
    confirmDeleteTrack: () => true,
    promptTrackName: () => null,
    addTrack: () => {},
    deleteTrack: () => {},
    renameTrack: () => {},
    ...over,
  };
}

describe('timeline rendering', () => {
  it('renders ruler, audio row and one row per storyboard track, and re-renders on change', async () => {
    const r = await createProject(new MemoryStorage(), 't');
    if (!r.ok) throw new Error(r.error);
    const tl = createTimeline(r.store, hooks());
    tl.render();
    expect(tl.content.querySelectorAll('.row--ruler')).toHaveLength(1);
    expect(tl.content.querySelectorAll('.row--audio')).toHaveLength(1);
    expect(tl.content.querySelectorAll('.row--track')).toHaveLength(1);
    addTrack(r.store);
    expect(tl.content.querySelectorAll('.row--track')).toHaveLength(2);
    const names = [...tl.content.querySelectorAll('.row__head--track .row__name')].map((n) => n.textContent);
    expect(names).toEqual(['分鏡 1', '分鏡 2']);
  });

  it('shows clips with their label and time range, and disables delete on the last track', async () => {
    const r = await createProject(new MemoryStorage(), 't');
    if (!r.ok) throw new Error(r.error);
    const tl = createTimeline(r.store, hooks());
    tl.render();
    expect((tl.content.querySelector('.row__del') as HTMLButtonElement).disabled).toBe(true);
    await createFromTemplate(r.store, { trackId: r.store.state.project.tracks[0].id, start: 62 });
    const clip = tl.content.querySelector('.clip')!;
    expect(clip.querySelector('.clip__time')!.textContent).toBe('01:02.000–01:07.000');
    expect(clip.querySelector('.clip__label')!.textContent).toBe('S01 要素');
  });

  // spectra-scenario: storyboard-tracks / No native tooltip
  it('gives clips no native tooltip, whether the file is there or missing', async () => {
    const r = await createProject(new MemoryStorage(), 't');
    if (!r.ok) throw new Error(r.error);
    const tl = createTimeline(r.store, hooks());
    tl.render();
    await createFromTemplate(r.store, { trackId: r.store.state.project.tracks[0].id, start: 0 });
    const clip = () => tl.content.querySelector('.clip')!;
    expect(clip().hasAttribute('title')).toBe(false);
    const id = r.store.state.project.clips[0].id;
    r.store.patch({ clipInfo: { [id]: { label: 'S01', missing: true, summary: { scene: null, effect: null, transition: null } } } });
    expect(clip().classList.contains('clip--missing')).toBe(true);
    expect(clip().hasAttribute('title')).toBe(false);
  });

  it('timeline width follows pixels per second and the 180 s default length', async () => {
    const r = await createProject(new MemoryStorage(), 't');
    if (!r.ok) throw new Error(r.error);
    r.store.state.pixelsPerSecond = 40;
    const tl = createTimeline(r.store, hooks());
    tl.render();
    expect(tl.content.style.width).toBe(`${128 + 180 * 40}px`);
    r.store.patch({ pixelsPerSecond: 100 });
    expect(tl.content.style.width).toBe(`${128 + 180 * 100}px`);
  });
});

describe('wheel', () => {
  async function setup() {
    const r = await createProject(new MemoryStorage(), 't');
    if (!r.ok) throw new Error(r.error);
    const tl = createTimeline(r.store, hooks());
    tl.render();
    const wheel = (init: WheelEventInit) => {
      const e = new WheelEvent('wheel', { cancelable: true, bubbles: true, ...init });
      tl.viewport.dispatchEvent(e);
      return e;
    };
    return { store: r.store, tl, wheel };
  }

  // spectra-scenario: audio-timeline / Zoom keeps the pointer time fixed
  it('Alt + wheel zooms and the Alt release is swallowed once', async () => {
    const { store, wheel } = await setup();
    expect(wheel({ deltaY: -100, altKey: true }).defaultPrevented).toBe(true);
    expect(store.state.pixelsPerSecond).toBeCloseTo(46);
    const release = () => {
      const e = new KeyboardEvent('keyup', { key: 'Alt', cancelable: true });
      onAltRelease(e);
      return e.defaultPrevented;
    };
    expect(release()).toBe(true);
    expect(release()).toBe(false);
  });

  // spectra-scenario: audio-timeline / Ctrl wheel scrolls vertically
  it('Ctrl + wheel scrolls vertically without zooming', async () => {
    const { store, tl, wheel } = await setup();
    expect(wheel({ deltaY: 100, ctrlKey: true }).defaultPrevented).toBe(true);
    expect(tl.viewport.scrollTop).toBe(100);
    expect(tl.viewport.scrollLeft).toBe(0);
    expect(store.state.pixelsPerSecond).toBe(40);
  });

  it('plain wheel scrolls horizontally', async () => {
    const { tl, wheel } = await setup();
    wheel({ deltaY: 100 });
    expect(tl.viewport.scrollLeft).toBe(100);
    expect(tl.viewport.scrollTop).toBe(0);
  });

  it('keeps the vertical position across a re-render', async () => {
    const { store, tl } = await setup();
    tl.viewport.scrollTop = 50;
    // a real browser clamps the scroll position when layout is read while the content is empty
    Object.defineProperty(tl.viewport, 'clientWidth', {
      get: () => {
        if (!tl.content.querySelector('.row--track')) tl.viewport.scrollTop = 0;
        return 800;
      },
    });
    store.patch({ pixelsPerSecond: 80 });
    expect(tl.viewport.scrollTop).toBe(50);
  });
});
