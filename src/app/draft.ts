import { PROJECT_FILE } from '../model/project';
import { MemoryStorage } from '../storage/memoryStorage';
import type { ProjectStorage } from '../storage/storage';
import { createProject, saveProject, errMsg, type StoreResult } from './projectCommands';
import type { AppStore } from './store';
import { UNSUPPORTED_MESSAGE } from './support';

export const DRAFT_TITLE = '未命名 MV';

/** A project that lives in memory until the user first saves it into a folder. */
export async function createDraft(title = DRAFT_TITLE): Promise<StoreResult> {
  const r = await createProject(new MemoryStorage(), title);
  if (r.ok) r.store.draft = true;
  return r;
}

/**
 * Copies a draft's files into an empty folder, switches the store to that folder and writes the
 * project file. Nothing is written when the folder is not empty.
 */
export async function materializeDraft(store: AppStore, target: ProjectStorage): Promise<{ ok: true } | { ok: false; error: string }> {
  const memory = store.storage;
  if (!(memory instanceof MemoryStorage)) return { ok: false, error: '專案已儲存在資料夾中' };
  if (!(await target.isEmpty())) return { ok: false, error: '資料夾必須為空' };
  try {
    for (const path of memory.filePaths()) {
      if (path === PROJECT_FILE) continue;
      const dir = path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : '';
      await target.copyIn(await memory.getFile(path), dir);
    }
    await target.mkdir('storyboards');
    await target.mkdir('audio');
  } catch (e) {
    return { ok: false, error: `儲存失敗：${errMsg(e)}` };
  }
  store.storage = target;
  store.draft = false;
  store.state.unsaved = true; // the project file itself has not been written yet
  if (!(await saveProject(store))) {
    store.storage = memory;
    store.draft = true;
    return { ok: false, error: store.state.message ?? '儲存失敗' };
  }
  return { ok: true };
}

export interface SaveDraftDeps {
  supported: boolean;
  /** Resolves null when the user cancels the picker. */
  pickDirectory(): Promise<FileSystemDirectoryHandle | null>;
  makeStorage(handle: FileSystemDirectoryHandle): ProjectStorage;
  remember(handle: FileSystemDirectoryHandle): Promise<void>;
}

/** First save of a draft: pick an empty folder and move the project into it. Resolves true when saved. */
export async function saveDraft(store: AppStore, deps: SaveDraftDeps): Promise<boolean> {
  if (!deps.supported) {
    store.notify(UNSUPPORTED_MESSAGE);
    return false;
  }
  const handle = await deps.pickDirectory();
  if (!handle) return false;
  const r = await materializeDraft(store, deps.makeStorage(handle));
  if (!r.ok) {
    store.notify(r.error);
    return false;
  }
  await deps.remember(handle);
  store.patch({});
  return true;
}
