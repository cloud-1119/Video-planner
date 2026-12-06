import type { ProjectStorage } from '../storage/storage';
import { createDraft } from './draft';
import { reopenRecent, type RecentStore } from './recentProject';
import type { AppStore } from './store';

export interface StartupResult {
  kind: 'project' | 'draft';
  store: AppStore;
}

export interface StartupDeps {
  supported: boolean;
  recent: RecentStore;
  makeStorage?: (h: FileSystemDirectoryHandle) => ProjectStorage;
}

/**
 * Decides what the timeline shows on launch: the remembered project when the browser still grants
 * access (never prompts — there is no user gesture at startup), otherwise an in-memory draft.
 */
export async function chooseStartup(deps: StartupDeps): Promise<StartupResult> {
  if (deps.supported) {
    const { result } = await reopenRecent(deps.recent, deps.makeStorage, false);
    if (result.ok) return { kind: 'project', store: result.store };
  }
  const draft = await createDraft();
  if (!draft.ok) throw new Error(draft.error);
  return { kind: 'draft', store: draft.store };
}
