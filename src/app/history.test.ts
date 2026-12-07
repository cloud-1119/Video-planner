import { describe, it, expect } from 'vitest';
import { MemoryStorage } from '../storage/memoryStorage';
import { createProject } from './projectCommands';
import { addTrack, createFromTemplate, renameTrack } from './storyboardCommands';
import type { AppStore } from './store';

async function fresh(): Promise<AppStore> {
  const r = await createProject(new MemoryStorage(), 't');
  if (!r.ok) throw new Error(r.error);
  return r.store;
}
const move = (store: AppStore, start: number) =>
  store.mutateProject((p) => {
    p.clips[0].start = start;
    p.clips[0].end = start + 5;
  });

describe('undo / redo', () => {
  // spectra-scenario: edit-history / Undo and redo a move
  it('undoes and redoes a move and marks the project unsaved', async () => {
    const store = await fresh();
    await createFromTemplate(store, { trackId: store.state.project.tracks[0].id, start: 10 });
    move(store, 20);
    store.patch({ unsaved: false });
    expect(store.undo()).toBe(true);
    expect(store.state.project.clips[0].start).toBe(10);
    expect(store.state.unsaved).toBe(true);
    expect(store.redo()).toBe(true);
    expect(store.state.project.clips[0].start).toBe(20);
  });

  // spectra-scenario: edit-history / New change clears redo
  it('a new change discards the redo steps', async () => {
    const store = await fresh();
    await createFromTemplate(store);
    move(store, 20);
    store.undo();
    addTrack(store);
    const before = structuredClone(store.state.project);
    expect(store.redo()).toBe(false);
    expect(store.state.project).toEqual(before);
  });

  it('does not record a change that changes nothing', async () => {
    const store = await fresh();
    renameTrack(store, store.state.project.tracks[0].id, '分鏡 1');
    expect(store.undo()).toBe(false);
  });

  it('keeps the latest 100 steps', async () => {
    const store = await fresh();
    for (let i = 0; i < 105; i++) addTrack(store);
    let n = 0;
    while (store.undo()) n++;
    expect(n).toBe(100);
    expect(store.state.project.tracks).toHaveLength(6);
  });

  it('drops a selection that points at a clip or track that no longer exists', async () => {
    const store = await fresh();
    const second = addTrack(store);
    await createFromTemplate(store, { trackId: second, start: 0 });
    store.undo();
    store.undo();
    expect(store.state.selectedClipIds).toEqual([]);
    expect(store.state.selectedTrackId).toBe(store.state.project.tracks[0].id);
  });
});
