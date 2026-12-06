import { describe, it, expect } from 'vitest';
import { MemoryStorage } from '../storage/memoryStorage';
import { createProject } from './projectCommands';
import { createProjectSwitcher, LEAVE_QUESTION } from './projectSwitch';
import { PERMISSION_DENIED, type RecentStore } from './recentProject';
import { UNSUPPORTED_MESSAGE } from './support';
import type { AppStore } from './store';
import { PROJECT_FILE } from '../model/project';

async function current() {
  const r = await createProject(new MemoryStorage(), '目前專案');
  if (!r.ok) throw new Error(r.error);
  return r.store;
}

function setup(over: {
  store?: AppStore; dirty?: boolean; confirm?: boolean; target?: MemoryStorage;
  picked?: boolean; supported?: boolean; recent?: Partial<RecentStore> & { handle?: unknown };
} = {}) {
  const log = { picks: 0, confirms: 0, entered: [] as AppStore[], remembered: 0, titles: 0 };
  const handle = {} as FileSystemDirectoryHandle;
  const recent: RecentStore = {
    get: async () => (over.recent?.handle === undefined ? null : (over.recent.handle as FileSystemDirectoryHandle)),
    set: async () => void log.remembered++,
  };
  return { log, build: async () => {
    const store = over.store ?? (await current());
    const sw = createProjectSwitcher({
      supported: over.supported ?? true,
      getStore: () => store,
      isDirty: () => over.dirty ?? false,
      confirmLeave: () => (log.confirms++, over.confirm ?? true),
      promptTitle: () => (log.titles++, '新專案'),
      pickDirectory: async () => (log.picks++, over.picked === false ? null : handle),
      makeStorage: () => over.target ?? new MemoryStorage(),
      recent,
      enter: async (s) => void log.entered.push(s),
    });
    return { sw, store };
  } };
}

describe('leaving a project with unsaved changes', () => {
  // spectra-scenario: project-workspace / Cancel leaving an unsaved project
  for (const action of ['newProject', 'openFolder', 'reopen'] as const) {
    it(`${action}: unsaved + cancel → asks, opens no picker, keeps the project`, async () => {
      const t = setup({ dirty: true, confirm: false });
      const { sw } = await t.build();
      await sw[action]();
      expect(t.log.confirms).toBe(1);
      expect(t.log.picks).toBe(0);
      expect(t.log.entered).toEqual([]);
    });
  }

  it('asks the documented question and continues after the user confirms', async () => {
    expect(LEAVE_QUESTION).toBe('目前專案有尚未儲存的變更，確定離開？');
    const t = setup({ dirty: true, confirm: true });
    const { sw } = await t.build();
    await sw.openFolder(); // empty folder → validation error, but the picker did open
    expect(t.log.confirms).toBe(1);
    expect(t.log.picks).toBe(1);
  });

  it('does not ask when nothing is unsaved', async () => {
    const t = setup({ dirty: false });
    const { sw } = await t.build();
    await sw.openFolder();
    expect(t.log.confirms).toBe(0);
  });
});

describe('failures keep the current project', () => {
  // spectra-scenario: project-workspace / Create in a non-empty folder
  it('new project into a non-empty folder: 資料夾必須為空, nothing written, project stays', async () => {
    const target = new MemoryStorage();
    await target.writeText('x.txt', 'x');
    const t = setup({ target });
    const { sw, store } = await t.build();
    await sw.newProject();
    expect(store.state.message).toBe('資料夾必須為空');
    expect(target.filePaths()).toEqual(['x.txt']);
    expect(t.log.entered).toEqual([]);
  });

  // spectra-scenario: project-workspace / Create in an empty folder
  it('new project into an empty folder enters it and remembers the folder', async () => {
    const target = new MemoryStorage();
    const t = setup({ target });
    const { sw } = await t.build();
    await sw.newProject();
    expect(await target.exists(PROJECT_FILE)).toBe(true);
    expect(t.log.entered).toHaveLength(1);
    expect(t.log.entered[0].state.project.title).toBe('新專案');
    expect(t.log.remembered).toBe(1);
  });

  // spectra-scenario: project-workspace / Reject an invalid project file
  it('opening an invalid project shows the error and keeps the current project', async () => {
    const bad = new MemoryStorage();
    await bad.writeText(PROJECT_FILE, '{not json');
    const t = setup({ target: bad });
    const { sw, store } = await t.build();
    await sw.openFolder();
    expect(store.state.message).toBe('專案檔不是有效的 JSON');
    expect(t.log.entered).toEqual([]);
  });

  // spectra-scenario: project-workspace / Open a valid project
  it('opening a valid project enters it', async () => {
    const good = new MemoryStorage();
    const r = await createProject(good, '舊作');
    expect(r.ok).toBe(true);
    const t = setup({ target: good });
    const { sw } = await t.build();
    await sw.openFolder();
    expect(t.log.entered[0].state.project.title).toBe('舊作');
  });

  // spectra-scenario: project-workspace / Permission denied on reopen
  it('reopen with denied permission shows 資料夾權限被拒絕 and keeps the project', async () => {
    const denied = { queryPermission: async () => 'prompt', requestPermission: async () => 'denied' };
    const t = setup({ recent: { handle: denied } });
    const { sw, store } = await t.build();
    await sw.reopen();
    expect(store.state.message).toBe(PERMISSION_DENIED);
    expect(t.log.entered).toEqual([]);
  });

  it('cancelling the picker changes nothing', async () => {
    const t = setup({ picked: false });
    const { sw, store } = await t.build();
    await sw.openFolder();
    expect(t.log.entered).toEqual([]);
    expect(store.state.message).toBeNull();
  });

  // spectra-scenario: project-workspace / Unsupported browser
  it('unsupported browser: new and open show the message instead of opening a picker', async () => {
    const t = setup({ supported: false });
    const { sw, store } = await t.build();
    await sw.newProject();
    expect(store.state.message).toBe(UNSUPPORTED_MESSAGE);
    await sw.openFolder();
    expect(t.log.picks).toBe(0);
  });
});
