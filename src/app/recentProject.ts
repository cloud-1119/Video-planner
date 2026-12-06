import { FsAccessStorage } from '../storage/fsAccessStorage';
import type { ProjectStorage } from '../storage/storage';
import { openProject, type StoreResult } from './projectCommands';

export interface RecentStore {
  get(): Promise<FileSystemDirectoryHandle | null>;
  set(handle: FileSystemDirectoryHandle): Promise<void>;
}

interface PermissionHandle {
  queryPermission(d: { mode: 'readwrite' }): Promise<PermissionState>;
  requestPermission(d: { mode: 'readwrite' }): Promise<PermissionState>;
}

/** Remembers the last project folder handle in IndexedDB. */
export class IdbRecentStore implements RecentStore {
  private open(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open('mv-planner', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('kv');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async get(): Promise<FileSystemDirectoryHandle | null> {
    try {
      const db = await this.open();
      return await new Promise((resolve, reject) => {
        const r = db.transaction('kv').objectStore('kv').get('recent');
        r.onsuccess = () => resolve((r.result as FileSystemDirectoryHandle | undefined) ?? null);
        r.onerror = () => reject(r.error);
      });
    } catch {
      return null;
    }
  }

  async set(handle: FileSystemDirectoryHandle): Promise<void> {
    try {
      const db = await this.open();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction('kv', 'readwrite');
        tx.objectStore('kv').put(handle, 'recent');
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      /* remembering the folder is best effort */
    }
  }
}

export const NO_RECENT = '沒有最近的專案';
export const PERMISSION_DENIED = '資料夾權限被拒絕';

export async function reopenRecent(
  recent: RecentStore,
  makeStorage: (h: FileSystemDirectoryHandle) => ProjectStorage = (h) => new FsAccessStorage(h),
  /** false: never show a permission prompt (used at startup, which has no user gesture). */
  interactive = true,
): Promise<{ result: StoreResult; handle: FileSystemDirectoryHandle | null }> {
  const handle = await recent.get();
  if (!handle) return { result: { ok: false, error: NO_RECENT }, handle: null };
  const perm = handle as unknown as Partial<PermissionHandle>;
  if (perm.queryPermission) {
    let state = await perm.queryPermission({ mode: 'readwrite' });
    if (state !== 'granted' && interactive && perm.requestPermission) state = await perm.requestPermission({ mode: 'readwrite' });
    if (state !== 'granted') return { result: { ok: false, error: PERMISSION_DENIED }, handle };
  }
  return { result: await openProject(makeStorage(handle)), handle };
}
