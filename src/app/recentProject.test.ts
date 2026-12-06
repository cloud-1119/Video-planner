import { describe, it, expect } from 'vitest';
import { MemoryStorage } from '../storage/memoryStorage';
import { createProject } from './projectCommands';
import { reopenRecent, NO_RECENT, PERMISSION_DENIED, type RecentStore } from './recentProject';

const fakeHandle = (perm: 'granted' | 'denied', query: 'granted' | 'prompt' = 'prompt') =>
  ({
    queryPermission: async () => query,
    requestPermission: async () => perm,
  }) as unknown as FileSystemDirectoryHandle;

const recentOf = (h: FileSystemDirectoryHandle | null): RecentStore => ({
  get: async () => h,
  set: async () => {},
});

describe('reopenRecent', () => {
  // spectra-scenario: project-workspace / Reopen after restarting the browser
  it('requests permission and opens the last project with its saved state', async () => {
    const s = new MemoryStorage();
    const created = await createProject(s, '夜行');
    expect(created.ok).toBe(true);
    const { result } = await reopenRecent(recentOf(fakeHandle('granted')), () => s);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.store.state.project.title).toBe('夜行');
  });

  it('does not ask again when permission is already granted', async () => {
    const s = new MemoryStorage();
    await createProject(s, 'x');
    const h = { queryPermission: async () => 'granted', requestPermission: async () => { throw new Error('asked'); } };
    const { result } = await reopenRecent(recentOf(h as unknown as FileSystemDirectoryHandle), () => s);
    expect(result.ok).toBe(true);
  });

  it('reports denied permission', async () => {
    const { result } = await reopenRecent(recentOf(fakeHandle('denied')), () => new MemoryStorage());
    expect(result).toEqual({ ok: false, error: PERMISSION_DENIED });
  });

  it('reports a folder that no longer holds a valid project', async () => {
    const { result } = await reopenRecent(recentOf(fakeHandle('granted')), () => new MemoryStorage());
    expect(result).toEqual({ ok: false, error: '找不到 project.mvplan.json' });
  });

  it('reports when nothing was opened before', async () => {
    const { result } = await reopenRecent(recentOf(null));
    expect(result).toEqual({ ok: false, error: NO_RECENT });
  });
});

describe('reopenRecent at startup (no user gesture)', () => {
  it('never prompts for permission when not interactive', async () => {
    const h = {
      queryPermission: async () => 'prompt',
      requestPermission: async () => { throw new Error('must not prompt'); },
    } as unknown as FileSystemDirectoryHandle;
    const { result } = await reopenRecent(recentOf(h), () => new MemoryStorage(), false);
    expect(result).toEqual({ ok: false, error: PERMISSION_DENIED });
  });
});
