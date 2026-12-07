import type { Project } from '../model/project';
import { NotFoundError } from '../storage/storage';
import type { AppStore } from './store';

/** Text of every clip's .md keyed by mdPath; null when missing. Other read errors are thrown. */
export async function readClipFiles(store: AppStore, project: Project): Promise<Record<string, string | null>> {
  return Object.fromEntries(
    await Promise.all(
      project.clips.map(async (c): Promise<[string, string | null]> => [
        c.mdPath,
        await store.storage.readText(c.mdPath).catch((e) => {
          if (e instanceof NotFoundError) return null;
          throw e;
        }),
      ]),
    ),
  );
}
