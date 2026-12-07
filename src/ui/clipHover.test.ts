import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { MemoryStorage } from '../storage/memoryStorage';
import { createProject, refreshClipInfo } from '../app/projectCommands';
import { createFromTemplate } from '../app/storyboardCommands';
import { S01_NODE_FILE } from '../flowchart/fixtures';
import { createTimeline } from './timeline';
import { attachClipHover, placeHoverBox } from './clipHover';

describe('placeHoverBox', () => {
  // spectra-scenario: storyboard-tracks / Flip below near the top edge
  // spectra-scenario: storyboard-tracks / Flip below near the top edge / placement
  it.each([
    [500, 400, 400, 308],
    [500, 60, 400, 72],
    [50, 400, 4, 308],
    [1180, 400, 996, 308],
  ])('pointer (%i, %i) → (%i, %i)', (x, y, left, top) => {
    expect(placeHoverBox({ x, y }, { width: 200, height: 80 }, { width: 1200, height: 800 })).toEqual({ left, top });
  });
});

describe('clip hover summary', () => {
  let cleanup = () => {};
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  async function setup() {
    const storage = new MemoryStorage();
    const r = await createProject(storage, 't');
    if (!r.ok) throw new Error(r.error);
    const store = r.store;
    const tl = createTimeline(store, {
      seek: () => {}, confirmDeleteTrack: () => true, promptTrackName: () => null,
      addTrack: () => {}, deleteTrack: () => {}, renameTrack: () => {},
    });
    document.body.append(tl.el);
    tl.render();
    await createFromTemplate(store, { trackId: store.state.project.tracks[0].id, start: 0 });
    await storage.writeText(store.state.project.clips[0].mdPath, S01_NODE_FILE);
    await refreshClipInfo(store);
    store.mutateProject((p) => (p.clips[0].end = 12.4));
    vi.useFakeTimers();
    const hover = attachClipHover(tl, store);
    cleanup = () => hover.destroy();
    const clip = () => tl.content.querySelector<HTMLElement>('.clip')!;
    const fire = (type: string, target: EventTarget = clip(), init: MouseEventInit = {}) => {
      const e = new MouseEvent(type, { bubbles: true, clientX: 300, clientY: 200, ...init });
      Object.defineProperty(e, 'pointerType', { value: 'mouse' });
      target.dispatchEvent(e);
    };
    const box = () => document.body.querySelector<HTMLElement>('.clip-hover');
    const lines = () => [...(box()?.children ?? [])].map((c) => c.textContent);
    return { store, storage, tl, hover, clip, fire, box, lines };
  }

  const rest = (ms = 1500) => vi.advanceTimersByTime(ms);

  // spectra-scenario: storyboard-tracks / Summary appears after resting
  it('shows the node lines after 1.5 s', async () => {
    const { fire, box, lines } = await setup();
    fire('pointerover');
    rest(1499);
    expect(box()).toBeNull();
    rest(1);
    expect(lines()).toEqual(['S01 前奏', '00:00.000–00:12.400', '場景：霓虹街道，雨夜反光的柏油路面與招…', '特效：鏡頭緩慢推進']);
  });

  // spectra-scenario: storyboard-tracks / Missing file
  it('says the file is missing', async () => {
    const { store, fire, lines } = await setup();
    store.patch({ clipInfo: { [store.state.project.clips[0].id]: { label: 'S01', missing: true, summary: { scene: null, effect: null, transition: null } } } });
    fire('pointerover');
    rest();
    expect(lines()).toEqual(['S01', '00:00.000–00:12.400', '檔案遺失']);
  });

  // spectra-scenario: storyboard-tracks / No summary before the delay
  it('shows nothing when the pointer leaves at 1.4 s', async () => {
    const { fire, clip, box } = await setup();
    fire('pointerover');
    rest(1400);
    fire('pointerout', clip(), { relatedTarget: document.body });
    rest();
    expect(box()).toBeNull();
  });

  // spectra-scenario: storyboard-tracks / Hidden on press and leave
  it('hides on press and on leave, not on moves between parts of the clip', async () => {
    const { fire, clip, box } = await setup();
    fire('pointerover');
    rest();
    fire('pointerout', clip(), { relatedTarget: clip().querySelector('.clip__label') });
    expect(box()).not.toBeNull();
    fire('pointerdown', clip(), { buttons: 1 });
    expect(box()).toBeNull();
    fire('pointermove');
    rest();
    fire('pointerout', clip(), { relatedTarget: document.body });
    expect(box()).toBeNull();
  });

  // spectra-scenario: storyboard-tracks / No summary while dragging
  it('shows nothing while a button is held', async () => {
    const { fire, clip, box } = await setup();
    fire('pointerover');
    fire('pointermove', clip(), { buttons: 1 });
    rest(2000);
    expect(box()).toBeNull();
  });

  it('follows the pointer and keeps the delay across a re-render', async () => {
    const { store, fire, box } = await setup();
    fire('pointerover');
    rest(1000);
    store.patch({ selectedClipIds: [store.state.project.clips[0].id] });
    fire('pointerover');
    rest(500);
    const first = box()!.style.left;
    fire('pointermove', undefined, { clientX: 400 });
    expect(box()!.style.left).not.toBe(first);
  });

  it.each(['scroll', 'wheel', 'blur', 'hide'])('hides on %s', async (kind) => {
    const { tl, hover, fire, box } = await setup();
    fire('pointerover');
    rest();
    if (kind === 'blur') window.dispatchEvent(new Event('blur'));
    else if (kind === 'hide') hover.hide();
    else tl.viewport.dispatchEvent(new Event(kind));
    expect(box()).toBeNull();
  });

  it('hides when the hovered clip is removed from the project', async () => {
    const { store, fire, box } = await setup();
    fire('pointerover');
    rest();
    store.mutateProject((p) => (p.clips = []));
    expect(box()).toBeNull();
  });

  it('leaves nothing behind after destroy', async () => {
    const { hover, fire, box } = await setup();
    fire('pointerover');
    hover.destroy();
    rest();
    fire('pointerover');
    rest();
    expect(box()).toBeNull();
  });
});
