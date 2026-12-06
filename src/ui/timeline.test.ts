import { describe, it, expect, beforeEach, vi } from 'vitest';
import { MemoryStorage } from '../storage/memoryStorage';
import { createProject } from '../app/projectCommands';
import { addTrack, createFromTemplate } from '../app/storyboardCommands';
import { createTimeline, type TimelineHooks } from './timeline';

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
