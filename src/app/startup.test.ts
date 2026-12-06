import { describe, it, expect } from 'vitest';
import { MemoryStorage } from '../storage/memoryStorage';
import { createProject } from './projectCommands';
import { chooseStartup } from './startup';
import type { RecentStore } from './recentProject';

const recentOf = (h: FileSystemDirectoryHandle | null): RecentStore => ({ get: async () => h, set: async () => {} });
const handle = (state: 'granted' | 'prompt') =>
  ({
    queryPermission: async () => state,
    requestPermission: async () => {
      throw new Error('must not prompt at startup');
    },
  }) as unknown as FileSystemDirectoryHandle;

async function validProject() {
  const s = new MemoryStorage();
  const r = await createProject(s, '夜行');
  if (!r.ok) throw new Error(r.error);
  return s;
}

describe('chooseStartup', () => {
  // spectra-scenario: project-workspace / First launch
  // spectra-scenario: project-workspace / Launch with a remembered project that still has access
  // spectra-scenario: project-workspace / Launch when the browser would need to prompt
  // spectra-scenario: project-workspace / Launch when the browser would need to prompt / startup outcomes
  it('none remembered → draft', async () => {
    const r = await chooseStartup({ supported: true, recent: recentOf(null) });
    expect(r.kind).toBe('draft');
    expect(r.store.draft).toBe(true);
    expect(r.store.state.project.title).toBe('未命名 MV');
    expect(r.store.state.project.tracks.map((t) => t.name)).toEqual(['分鏡 1']);
  });

  it('remembered + granted + valid project → that project opens', async () => {
    const s = await validProject();
    const r = await chooseStartup({ supported: true, recent: recentOf(handle('granted')), makeStorage: () => s });
    expect(r.kind).toBe('project');
    expect(r.store.draft).toBe(false);
    expect(r.store.state.project.title).toBe('夜行');
  });

  it('remembered + prompt → draft, and never asks for permission', async () => {
    const s = await validProject();
    const r = await chooseStartup({ supported: true, recent: recentOf(handle('prompt')), makeStorage: () => s });
    expect(r.kind).toBe('draft');
  });

  it('remembered + granted but no project file → draft', async () => {
    const r = await chooseStartup({
      supported: true, recent: recentOf(handle('granted')), makeStorage: () => new MemoryStorage(),
    });
    expect(r.kind).toBe('draft');
  });

  it('unsupported browser → draft without touching the remembered folder', async () => {
    const r = await chooseStartup({
      supported: false,
      recent: { get: async () => { throw new Error('must not read'); }, set: async () => {} },
    });
    expect(r.kind).toBe('draft');
  });
});
