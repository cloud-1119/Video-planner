import { describe, it, expect, vi } from 'vitest';
import { MemoryStorage } from '../storage/memoryStorage';
import { createProject } from './projectCommands';
import { addTrack, createFromTemplate } from './storyboardCommands';
import { splitAtPlayhead, duplicateClips, NO_CLIP_TO_SPLIT, SPLIT_TOO_SHORT } from './clipOps';

const clean = { isDirty: () => false, currentClipId: () => null, saveIfDirty: async () => null };

/** One clip S01 spanning 10–20 s with the given file text. */
async function setup(text = '---\nid: "S01"\ntitle: "開場"\n---\n\n內文\n') {
  const s = new MemoryStorage();
  const r = await createProject(s, 't');
  if (!r.ok) throw new Error(r.error);
  const store = r.store;
  await createFromTemplate(store, { trackId: store.state.project.tracks[0].id, start: 10 });
  store.state.project.clips[0].end = 20;
  await s.writeText('storyboards/S01.md', text);
  store.patch({ selectedClipIds: [], playhead: 14 });
  const spans = () => store.state.project.clips.map((c) => [c.mdPath, c.start, c.end]);
  return { s, store, spans };
}

describe('splitAtPlayhead', () => {
  // spectra-scenario: storyboard-tracks / Split one clip
  it('keeps the file for the first part and copies it for the second, as one undo step', async () => {
    const { s, store, spans } = await setup();
    expect(await splitAtPlayhead(store, clean)).toBe(1);
    expect(spans()).toEqual([['storyboards/S01.md', 10, 14], ['storyboards/S02.md', 14, 20]]);
    const copy = await s.readText('storyboards/S02.md');
    expect(copy).toMatch(/id: "?S02"?/);
    expect(copy).toContain('title: "開場"');
    expect(copy).toContain('內文');
    store.undo();
    expect(spans()).toEqual([['storyboards/S01.md', 10, 20]]);
    expect(await s.exists('storyboards/S02.md')).toBe(true);
  });

  // spectra-scenario: storyboard-tracks / Too close to an edge
  it('does not split when a part would be shorter than 0.5 s', async () => {
    const { s, store, spans } = await setup();
    store.patch({ playhead: 10.2 });
    expect(await splitAtPlayhead(store, clean)).toBe(0);
    expect(spans()).toHaveLength(1);
    expect(store.state.message).toBe(SPLIT_TOO_SHORT);
    expect(await s.exists('storyboards/S02.md')).toBe(false);
  });

  it.each([
    ['invalid frontmatter', '---\ntitle: *x*\n---\n內文\n'],
    ['no frontmatter', '# 只有內文\n'],
    ['frontmatter without id', '---\ntitle: "a"\n---\n內文\n'],
  ])('copies the text unchanged with %s', async (_name, text) => {
    const { s, store } = await setup(text);
    await splitAtPlayhead(store, clean);
    expect(await s.readText('storyboards/S02.md')).toBe(text);
  });

  it('splits only the selected clips, or every clip under the playhead with no selection', async () => {
    const { store } = await setup();
    const second = addTrack(store);
    await createFromTemplate(store, { trackId: second, start: 12 });
    store.patch({ selectedClipIds: [store.state.project.clips[1].id], playhead: 14 });
    expect(await splitAtPlayhead(store, clean)).toBe(1);
    store.undo();
    store.patch({ selectedClipIds: [] });
    expect(await splitAtPlayhead(store, clean)).toBe(2);
    store.undo();
    expect(store.state.project.clips).toHaveLength(2);
  });

  it('says so when nothing eligible is under the playhead', async () => {
    const { store } = await setup();
    store.patch({ playhead: 50 });
    expect(await splitAtPlayhead(store, clean)).toBe(0);
    expect(store.state.message).toBe(NO_CLIP_TO_SPLIT);
  });

  it('reports a missing source file and leaves the project alone', async () => {
    const { store, spans } = await setup();
    store.state.project.clips[0].mdPath = 'storyboards/gone.md';
    expect(await splitAtPlayhead(store, clean)).toBe(0);
    expect(spans()).toHaveLength(1);
    expect(store.state.message).toBe('檔案遺失：storyboards/gone.md');
  });

  it('leaves the project alone when writing the new file fails', async () => {
    const { s, store, spans } = await setup();
    vi.spyOn(s, 'writeText').mockRejectedValue(new Error('權限被撤銷'));
    expect(await splitAtPlayhead(store, clean)).toBe(0);
    expect(spans()).toHaveLength(1);
    expect(store.state.message).toBe('建立失敗：權限被撤銷');
  });

  it('saves unsaved editor text first, and cancels the whole split when that save is cancelled', async () => {
    const { s, store, spans } = await setup();
    const id = store.state.project.clips[0].id;
    const editor = (outcome: 'saved' | 'cancelled') => ({
      isDirty: () => true,
      currentClipId: () => id,
      saveIfDirty: async () => {
        if (outcome === 'saved') await s.writeText('storyboards/S01.md', '新內文');
        return outcome;
      },
    });
    expect(await splitAtPlayhead(store, editor('cancelled'))).toBe(0);
    expect(spans()).toHaveLength(1);
    await splitAtPlayhead(store, editor('saved'));
    expect(await s.readText('storyboards/S02.md')).toBe('新內文');
  });

  it('ignores a second trigger while one is running', async () => {
    const { store } = await setup();
    const both = await Promise.all([splitAtPlayhead(store, clean), splitAtPlayhead(store, clean)]);
    expect(both).toEqual([1, 0]);
    expect(store.state.project.clips).toHaveLength(2);
  });
});

describe('duplicateClips', () => {
  const place = (store: Awaited<ReturnType<typeof setup>>['store'], start: number) => {
    const c = store.state.project.clips[0];
    return [{ sourceId: c.id, trackId: c.trackId, start, end: start + (c.end - c.start) }];
  };

  // spectra-scenario: storyboard-tracks / Copy to free space
  it('creates the copy with a new file, selects it and undoes in one step', async () => {
    const { s, store, spans } = await setup();
    expect(await duplicateClips(store, clean, place(store, 30))).toBe(1);
    expect(spans()).toEqual([['storyboards/S01.md', 10, 20], ['storyboards/S02.md', 30, 40]]);
    expect(await s.readText('storyboards/S02.md')).toContain('內文');
    expect(store.state.selectedClipIds).toEqual([store.state.project.clips[1].id]);
    store.undo();
    expect(spans()).toHaveLength(1);
  });

  // spectra-scenario: storyboard-tracks / Drop on an occupied range
  it.each([['overlapping', 15], ['before 0', -1], ['past the end', 175]])('creates nothing when %s', async (_n, start) => {
    const { s, store, spans } = await setup();
    expect(await duplicateClips(store, clean, place(store, start))).toBe(0);
    expect(spans()).toHaveLength(1);
    expect(await s.exists('storyboards/S02.md')).toBe(false);
    expect(store.state.message).toBe('此位置空間不足');
  });

  it('creates nothing when one of the sources is missing', async () => {
    const { s, store } = await setup();
    await createFromTemplate(store, { trackId: store.state.project.tracks[0].id, start: 30 });
    store.state.project.clips[1].mdPath = 'storyboards/gone.md';
    const placements = store.state.project.clips.map((c) => ({
      sourceId: c.id, trackId: c.trackId, start: c.start + 50, end: c.end + 50,
    }));
    expect(await duplicateClips(store, clean, placements)).toBe(0);
    expect(store.state.project.clips).toHaveLength(2);
    expect(await s.list('storyboards')).toEqual(['S01.md', 'S02.md']);
    expect(store.state.message).toBe('檔案遺失：storyboards/gone.md');
  });
});
