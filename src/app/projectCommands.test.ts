import { describe, it, expect } from 'vitest';
import { MemoryStorage } from '../storage/memoryStorage';
import { createProject, openProject, saveProject } from './projectCommands';
import { PROJECT_FILE, serializeProject } from '../model/project';
import { DEFAULT_TEMPLATE } from '../md/template';

const sampleProject = (clips: unknown[] = []) =>
  JSON.stringify({
    version: 1, title: '夜行', audio: null,
    tracks: [{ id: 't1', name: '分鏡 1' }],
    clips,
  });

describe('createProject', () => {
  // spectra-scenario: project-workspace / Create in an empty folder
  it('writes the project skeleton into an empty folder', async () => {
    const s = new MemoryStorage();
    const r = await createProject(s, '夜行');
    expect(r.ok).toBe(true);
    expect(await s.exists(PROJECT_FILE)).toBe(true);
    expect(await s.exists('storyboards')).toBe(true);
    expect(await s.exists('audio')).toBe(true);
    expect(await s.readText('templates/storyboard.md')).toBe(DEFAULT_TEMPLATE);
    if (!r.ok) return;
    expect(r.store.state.project.title).toBe('夜行');
    expect(r.store.state.project.tracks.map((t) => t.name)).toEqual(['分鏡 1']);
    expect(r.store.state.project.clips).toEqual([]);
    expect(r.store.state.unsaved).toBe(false);
  });

  // spectra-scenario: project-workspace / Create in a non-empty folder
  it('refuses a non-empty folder and writes nothing', async () => {
    const s = new MemoryStorage();
    await s.writeText('existing.txt', 'x');
    const before = await s.list('');
    const r = await createProject(s, '夜行');
    expect(r).toEqual({ ok: false, error: '資料夾必須為空' });
    expect(await s.list('')).toEqual(before);
  });
});

describe('openProject', () => {
  // spectra-scenario: project-workspace / Open a valid project
  it('opens a valid project with its stored clips', async () => {
    const s = new MemoryStorage();
    await s.writeText('storyboards/S01.md', '---\nid: S01\ntitle: 前奏\n---\n');
    await s.writeText(
      PROJECT_FILE,
      sampleProject([{ id: 'c1', trackId: 't1', mdPath: 'storyboards/S01.md', start: 12.4, end: 31 }]),
    );
    const r = await openProject(s);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.store.state.project.clips[0]).toMatchObject({ start: 12.4, end: 31 });
    expect(r.store.state.clipInfo.c1).toEqual({ label: 'S01 前奏', missing: false, summary: { scene: null, effect: null, transition: null } });
  });

  // spectra-scenario: project-workspace / Reject an invalid project file
  it('reports validation errors', async () => {
    const empty = new MemoryStorage();
    expect(await openProject(empty)).toEqual({ ok: false, error: '找不到 project.mvplan.json' });
    const bad = new MemoryStorage();
    await bad.writeText(PROJECT_FILE, '{not json');
    expect(await openProject(bad)).toEqual({ ok: false, error: '專案檔不是有效的 JSON' });
  });

  // spectra-scenario: project-workspace / Storyboard file deleted outside the tool
  it('marks clips whose .md is missing and still opens the project', async () => {
    const s = new MemoryStorage();
    await s.writeText(
      PROJECT_FILE,
      sampleProject([{ id: 'c2', trackId: 't1', mdPath: 'storyboards/S02.md', start: 1, end: 6 }]),
    );
    const r = await openProject(s);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.store.state.clipInfo.c2.missing).toBe(true);
  });
});

describe('saveProject and unsaved state', () => {
  // spectra-scenario: project-workspace / Save clears the unsaved marker
  it('marks unsaved on change and clears it after saving the new times', async () => {
    const s = new MemoryStorage();
    await s.writeText(
      PROJECT_FILE,
      sampleProject([{ id: 'c1', trackId: 't1', mdPath: 'a.md', start: 1, end: 6 }]),
    );
    const r = await openProject(s);
    if (!r.ok) throw new Error('open failed');
    const store = r.store;
    expect(store.state.unsaved).toBe(false);
    store.mutateProject((p) => {
      p.clips[0].start = 10;
      p.clips[0].end = 15;
    });
    expect(store.state.unsaved).toBe(true);
    expect(await saveProject(store)).toBe(true);
    expect(store.state.unsaved).toBe(false);
    const saved = JSON.parse(await s.readText(PROJECT_FILE));
    expect(saved.clips[0]).toMatchObject({ start: 10, end: 15 });
    expect(await s.readText(PROJECT_FILE)).toBe(serializeProject(store.state.project));
  });

  it('keeps the unsaved flag and shows the error when writing fails', async () => {
    const s = new MemoryStorage();
    await s.writeText(PROJECT_FILE, sampleProject());
    const r = await openProject(s);
    if (!r.ok) throw new Error('open failed');
    r.store.mutateProject((p) => (p.title = '新標題'));
    s.writeText = async () => {
      throw new Error('disk full');
    };
    expect(await saveProject(r.store)).toBe(false);
    expect(r.store.state.unsaved).toBe(true);
    expect(r.store.state.message).toBe('儲存失敗：disk full');
  });
});

describe('opening a project without settings', () => {
  // spectra-scenario: project-workspace / Open a project file written before settings existed
  it('is not marked unsaved and the next save writes settings', async () => {
    const s = new MemoryStorage();
    await s.writeText(PROJECT_FILE, sampleProject());
    const r = await openProject(s);
    if (!r.ok) throw new Error(r.error);
    expect(r.store.state.unsaved).toBe(false);
    await saveProject(r.store);
    expect(JSON.parse(await s.readText(PROJECT_FILE)).settings.fps).toBe(30);
  });
});
