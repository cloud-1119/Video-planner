import { describe, it, expect } from 'vitest';
import { MemoryStorage } from '../storage/memoryStorage';
import { createProject } from './projectCommands';
import {
  addTrack, deleteClips, deleteTrack, importMdFiles, createFromTemplate, renameTrack,
} from './storyboardCommands';
import { parseMd } from '../md/frontmatter';
import type { AppStore } from './store';

async function fresh(): Promise<{ s: MemoryStorage; store: AppStore }> {
  const s = new MemoryStorage();
  const r = await createProject(s, 't');
  if (!r.ok) throw new Error(r.error);
  return { s, store: r.store };
}
const md = (name: string, text = '# x') => new File([text], name);
const t0 = (store: AppStore) => store.state.project.tracks[0].id;

describe('tracks', () => {
  // spectra-scenario: storyboard-tracks / Add a track
  it('adds a track with the next unused number and marks unsaved', async () => {
    const { store } = await fresh();
    addTrack(store);
    store.patch({ unsaved: false });
    addTrack(store);
    expect(store.state.project.tracks.map((t) => t.name)).toEqual(['分鏡 1', '分鏡 2', '分鏡 3']);
    expect(store.state.unsaved).toBe(true);
  });

  it('renames a track', async () => {
    const { store } = await fresh();
    renameTrack(store, t0(store), '主軌');
    expect(store.state.project.tracks[0].name).toBe('主軌');
  });

  // spectra-scenario: storyboard-tracks / Delete a track with clips
  it('deleting a track with clips needs confirmation, removes the clips and keeps the .md files', async () => {
    const { s, store } = await fresh();
    const second = addTrack(store);
    await importMdFiles(store, [md('a.md')], { trackId: second, start: 0 });
    await importMdFiles(store, [md('b.md')], { trackId: second, start: 10 });
    expect(store.state.project.clips).toHaveLength(2);
    expect(deleteTrack(store, second, () => false)).toBe(false);
    expect(store.state.project.tracks).toHaveLength(2);
    expect(deleteTrack(store, second, () => true)).toBe(true);
    expect(store.state.project.tracks).toHaveLength(1);
    expect(store.state.project.clips).toHaveLength(0);
    expect(await s.exists('storyboards/a.md')).toBe(true);
    expect(await s.exists('storyboards/b.md')).toBe(true);
  });

  it('never deletes the last remaining track', async () => {
    const { store } = await fresh();
    expect(deleteTrack(store, t0(store), () => true)).toBe(false);
    expect(store.state.project.tracks).toHaveLength(1);
  });
});

describe('importMdFiles', () => {
  // spectra-scenario: storyboard-tracks / Drop into open space
  it('copies the file into storyboards/ and places a 5 s clip at the drop time', async () => {
    const { s, store } = await fresh();
    const n = await importMdFiles(store, [md('intro.md', '# 開場')], { trackId: t0(store), start: 3 });
    expect(n).toBe(1);
    expect(await s.readText('storyboards/intro.md')).toBe('# 開場');
    expect(store.state.project.clips[0]).toMatchObject({ mdPath: 'storyboards/intro.md', start: 3, end: 8 });
    expect(store.state.clipInfo[store.state.project.clips[0].id].label).toBe('開場');
  });

  // spectra-scenario: storyboard-tracks / Name collision on import
  it('uses the first free suffix on name collisions', async () => {
    const { s, store } = await fresh();
    await s.writeText('storyboards/intro.md', 'a');
    await s.writeText('storyboards/intro-2.md', 'b');
    await importMdFiles(store, [md('intro.md')], { trackId: t0(store), start: 0 });
    expect(store.state.project.clips[0].mdPath).toBe('storyboards/intro-3.md');
  });

  // spectra-scenario: storyboard-tracks / Placement fits the gap
  // spectra-scenario: storyboard-tracks / Placement fits the gap / placement outcomes
  it('shortens the new clip to the free gap', async () => {
    const { store } = await fresh();
    await importMdFiles(store, [md('a.md')], { trackId: t0(store), start: 10 });
    store.mutateProject((p) => (p.clips[0].end = 20));
    await importMdFiles(store, [md('b.md')], { trackId: t0(store), start: 7 });
    expect(store.state.project.clips[1]).toMatchObject({ start: 7, end: 10 });
  });

  it('rejects when the gap is shorter than 0.5 s and copies nothing', async () => {
    const { s, store } = await fresh();
    await importMdFiles(store, [md('a.md')], { trackId: t0(store), start: 10 });
    store.mutateProject((p) => (p.clips[0].end = 20));
    const before = await s.list('storyboards');
    const n = await importMdFiles(store, [md('c.md')], { trackId: t0(store), start: 9.8 });
    expect(n).toBe(0);
    expect(store.state.message).toBe('此位置空間不足');
    expect(await s.list('storyboards')).toEqual(before);
  });

  it('rejects files without the .md extension', async () => {
    const { s, store } = await fresh();
    const n = await importMdFiles(store, [md('notes.txt')], { trackId: t0(store), start: 0 });
    expect(n).toBe(0);
    expect(store.state.message).toBe('只接受 .md 檔');
    expect(await s.exists('storyboards/notes.txt')).toBe(false);
  });

  it('button import starts at the playhead on the selected track', async () => {
    const { store } = await fresh();
    const second = addTrack(store);
    store.patch({ playhead: 12, selectedTrackId: second });
    await importMdFiles(store, [md('a.md')]);
    expect(store.state.project.clips[0]).toMatchObject({ trackId: second, start: 12, end: 17 });
  });
});

describe('createFromTemplate', () => {
  // spectra-scenario: storyboard-tracks / Next free number
  it('creates the smallest free S<NN>.md with its id in the frontmatter', async () => {
    const { s, store } = await fresh();
    await s.writeText('storyboards/S01.md', 'x');
    await s.writeText('storyboards/S03.md', 'x');
    const id = await createFromTemplate(store, { trackId: t0(store), start: 0 });
    expect(id).not.toBeNull();
    const text = await s.readText('storyboards/S02.md');
    expect(parseMd(text).data!.id).toBe('S02');
    expect(store.state.project.clips[0].mdPath).toBe('storyboards/S02.md');
  });

  // spectra-scenario: storyboard-template / Edited template is used
  it('uses the edited project template', async () => {
    const { s, store } = await fresh();
    const tpl = await s.readText('templates/storyboard.md');
    await s.writeText('templates/storyboard.md', tpl + '\n### 道具\n');
    await createFromTemplate(store, { trackId: t0(store), start: 0 });
    expect(await s.readText('storyboards/S01.md')).toContain('### 道具');
  });

  // spectra-scenario: storyboard-template / User-customized template (missing file)
  it('falls back to the built-in template when the template file is missing', async () => {
    const { s, store } = await fresh();
    (s as unknown as { files: Map<string, unknown> }).files.delete('templates/storyboard.md');
    await createFromTemplate(store, { trackId: t0(store), start: 0 });
    expect(await s.readText('storyboards/S01.md')).toContain('### 音樂對齊');
  });
});

describe('deleteClip', () => {
  // spectra-scenario: storyboard-tracks / Delete keeps the file
  it('removes the clip but keeps its .md file', async () => {
    const { s, store } = await fresh();
    const id = await createFromTemplate(store, { trackId: t0(store), start: 0 });
    deleteClips(store, [id!]);
    expect(store.state.project.clips).toHaveLength(0);
    expect(store.state.selectedClipIds).toEqual([]);
    expect(await s.exists('storyboards/S01.md')).toBe(true);
  });
});

describe('delete several clips', () => {
  // spectra-scenario: edit-history / Group delete is one step
  it('one undo brings all three clips back', async () => {
    const { s, store } = await fresh();
    for (const start of [0, 10, 20]) await createFromTemplate(store, { trackId: t0(store), start });
    deleteClips(store, store.state.project.clips.map((c) => c.id));
    expect(store.state.project.clips).toHaveLength(0);
    expect(await s.exists('storyboards/S01.md')).toBe(true);
    store.undo();
    expect(store.state.project.clips).toHaveLength(3);
  });
});
