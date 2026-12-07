import { describe, it, expect } from 'vitest';
import { MemoryStorage } from '../storage/memoryStorage';
import { createDraft, materializeDraft } from './draft';
import { importMdFiles } from './storyboardCommands';
import { loadAudio } from './audioCommands';
import { openProject } from './projectCommands';
import { PROJECT_FILE } from '../model/project';

async function draftWithContent() {
  const r = await createDraft();
  if (!r.ok) throw new Error(r.error);
  const store = r.store;
  await importMdFiles(store, [new File(['# 開場'], 'intro.md')], { trackId: store.state.project.tracks[0].id, start: 2 });
  await loadAudio(store, new File(['RIFFdata'], 'song.wav'), async () => ({ duration: 12, channels: [new Float32Array(4)] }));
  return store;
}

describe('draft project', () => {
  it('starts as an in-memory draft with one empty track', async () => {
    const r = await createDraft();
    expect(r.ok && r.store.draft).toBe(true);
    expect(r.ok && r.store.state.project.tracks.map((t) => t.name)).toEqual(['分鏡 1']);
  });

  // spectra-scenario: project-settings / Defaults of a new draft
  it('starts with the default settings', async () => {
    const r = await createDraft();
    expect(r.ok && r.store.state.project.settings).toEqual(
      { fps: 30, width: 1920, height: 1080, bpm: null, beatsPerBar: 4, firstBeat: 0, style: '' });
  });

  it('first save copies everything into an empty folder and switches to it', async () => {
    const store = await draftWithContent();
    const target = new MemoryStorage();
    expect(await materializeDraft(store, target)).toEqual({ ok: true });
    expect(store.draft).toBe(false);
    expect(store.storage).toBe(target);
    expect(await target.readText('storyboards/intro.md')).toBe('# 開場');
    expect(await target.exists('audio/song.wav')).toBe(true);
    expect(await target.exists('templates/storyboard.md')).toBe(true);
    expect(store.state.unsaved).toBe(false);
    const reopened = await openProject(target);
    expect(reopened.ok && reopened.store.state.project.clips[0].mdPath).toBe('storyboards/intro.md');
    expect(reopened.ok && reopened.store.state.project.audio?.path).toBe('audio/song.wav');
  });

  it('refuses a non-empty folder, writes nothing and stays a draft', async () => {
    const store = await draftWithContent();
    const target = new MemoryStorage();
    await target.writeText('x.txt', 'x');
    expect(await materializeDraft(store, target)).toEqual({ ok: false, error: '資料夾必須為空' });
    expect(store.draft).toBe(true);
    expect(await target.exists(PROJECT_FILE)).toBe(false);
    expect(target.filePaths()).toEqual(['x.txt']);
  });
});

import { saveDraft } from './draft';
import { UNSUPPORTED_MESSAGE } from './support';

describe('saveDraft (first save flow)', () => {
  const handle = {} as FileSystemDirectoryHandle;
  const deps = (over: Partial<Parameters<typeof saveDraft>[1]> = {}, remembered: unknown[] = []) => ({
    supported: true,
    pickDirectory: async () => handle,
    makeStorage: () => new MemoryStorage(),
    remember: async (h: FileSystemDirectoryHandle) => void remembered.push(h),
    ...over,
  });

  // spectra-scenario: project-workspace / First save of a draft
  it('saves into the picked empty folder, remembers it and ends the draft', async () => {
    const store = await draftWithContent();
    const target = new MemoryStorage();
    const remembered: unknown[] = [];
    expect(await saveDraft(store, deps({ makeStorage: () => target }, remembered))).toBe(true);
    expect(store.draft).toBe(false);
    expect(await target.readText('storyboards/intro.md')).toBe('# 開場');
    expect(remembered).toEqual([handle]);
  });

  // spectra-scenario: project-workspace / Draft saved into a non-empty folder
  it('non-empty folder: shows the message, writes nothing, stays a draft, remembers nothing', async () => {
    const store = await draftWithContent();
    const target = new MemoryStorage();
    await target.writeText('x.txt', 'x');
    const remembered: unknown[] = [];
    expect(await saveDraft(store, deps({ makeStorage: () => target }, remembered))).toBe(false);
    expect(store.state.message).toBe('資料夾必須為空');
    expect(target.filePaths()).toEqual(['x.txt']);
    expect(store.draft).toBe(true);
    expect(remembered).toEqual([]);
  });

  it('cancelling the picker leaves the draft unchanged and silent', async () => {
    const store = await draftWithContent();
    store.state.message = null;
    expect(await saveDraft(store, deps({ pickDirectory: async () => null }))).toBe(false);
    expect(store.draft).toBe(true);
    expect(store.state.message).toBeNull();
  });

  // spectra-scenario: project-workspace / Unsupported browser
  it('unsupported browser: shows the Chrome/Edge message and never opens the picker', async () => {
    const store = await draftWithContent();
    let picked = 0;
    const ok = await saveDraft(store, deps({ supported: false, pickDirectory: async () => (picked++, handle) }));
    expect(ok).toBe(false);
    expect(picked).toBe(0);
    expect(store.state.message).toBe(UNSUPPORTED_MESSAGE);
    expect(store.draft).toBe(true);
  });
});
