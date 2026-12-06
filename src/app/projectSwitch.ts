import { createProject, openProject, type StoreResult } from './projectCommands';
import { reopenRecent, type RecentStore } from './recentProject';
import type { AppStore } from './store';
import { UNSUPPORTED_MESSAGE } from './support';
import type { ProjectStorage } from '../storage/storage';

export const LEAVE_QUESTION = '目前專案有尚未儲存的變更，確定離開？';

export interface SwitcherDeps {
  supported: boolean;
  getStore(): AppStore | null;
  /** True when the project is unsaved or the editor holds unsaved edits. */
  isDirty(): boolean;
  confirmLeave(): boolean;
  /** Title for a new project; null cancels. */
  promptTitle(): string | null;
  pickDirectory(): Promise<FileSystemDirectoryHandle | null>;
  makeStorage(handle: FileSystemDirectoryHandle): ProjectStorage;
  recent: RecentStore;
  enter(store: AppStore): Promise<void>;
}

export interface ProjectSwitcher {
  newProject(): Promise<void>;
  openFolder(): Promise<void>;
  reopen(): Promise<void>;
}

/** New / open / reopen, each guarded against losing unsaved work; failures keep the current project. */
export function createProjectSwitcher(d: SwitcherDeps): ProjectSwitcher {
  const fail = (message: string) => d.getStore()?.notify(message);
  const mayLeave = () => !d.isDirty() || d.confirmLeave();

  async function finish(r: StoreResult, handle: FileSystemDirectoryHandle | null) {
    if (!r.ok) return fail(r.error);
    if (handle) await d.recent.set(handle);
    await d.enter(r.store);
  }

  return {
    async newProject() {
      if (!d.supported) return fail(UNSUPPORTED_MESSAGE);
      if (!mayLeave()) return;
      const title = d.promptTitle();
      if (title === null) return;
      const handle = await d.pickDirectory();
      if (!handle) return;
      await finish(await createProject(d.makeStorage(handle), title.trim() || '未命名 MV'), handle);
    },
    async openFolder() {
      if (!d.supported) return fail(UNSUPPORTED_MESSAGE);
      if (!mayLeave()) return;
      const handle = await d.pickDirectory();
      if (!handle) return;
      await finish(await openProject(d.makeStorage(handle)), handle);
    },
    async reopen() {
      if (!mayLeave()) return;
      const { result, handle } = await reopenRecent(d.recent, d.makeStorage);
      await finish(result, handle);
    },
  };
}
