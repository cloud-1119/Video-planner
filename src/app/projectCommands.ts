import { newId } from '../model/id';
import { PROJECT_FILE, parseProject, serializeProject, type Project } from '../model/project';
import { DEFAULT_SETTINGS } from '../model/settings';
import { parseMd } from '../md/frontmatter';
import { clipLabel } from '../md/label';
import { DEFAULT_TEMPLATE, TEMPLATE_PATH } from '../md/template';
import type { ProjectStorage } from '../storage/storage';
import { AppStore, type ClipRuntime } from './store';

export type StoreResult = { ok: true; store: AppStore } | { ok: false; error: string };

export const FIRST_TRACK_NAME = '分鏡 1';

export async function createProject(storage: ProjectStorage, title: string): Promise<StoreResult> {
  if (!(await storage.isEmpty())) return { ok: false, error: '資料夾必須為空' };
  const project: Project = {
    version: 1,
    title,
    audio: null,
    settings: { ...DEFAULT_SETTINGS },
    tracks: [{ id: newId(), name: FIRST_TRACK_NAME }],
    clips: [],
  };
  try {
    await storage.mkdir('storyboards');
    await storage.mkdir('audio');
    await storage.writeText(TEMPLATE_PATH, DEFAULT_TEMPLATE);
    await storage.writeText(PROJECT_FILE, serializeProject(project));
  } catch (e) {
    return { ok: false, error: `儲存失敗：${errMsg(e)}` };
  }
  const store = new AppStore(storage, project);
  store.state.selectedTrackId = project.tracks[0].id;
  return { ok: true, store };
}

export async function openProject(storage: ProjectStorage): Promise<StoreResult> {
  const text = (await storage.exists(PROJECT_FILE)) ? await storage.readText(PROJECT_FILE) : null;
  const parsed = parseProject(text);
  if (!parsed.ok) return { ok: false, error: parsed.error };
  const store = new AppStore(storage, parsed.project);
  store.state.selectedTrackId = parsed.project.tracks[0]?.id ?? null;
  await refreshClipInfo(store);
  return { ok: true, store };
}

/** Re-reads every clip's .md file to update labels and missing markings. */
export async function refreshClipInfo(store: AppStore): Promise<void> {
  const entries = await Promise.all(
    store.state.project.clips.map(async (clip): Promise<[string, ClipRuntime]> => {
      const fileName = clip.mdPath.split('/').pop() ?? clip.mdPath;
      try {
        const parsed = parseMd(await store.storage.readText(clip.mdPath));
        return [clip.id, { label: clipLabel(parsed, fileName), missing: false }];
      } catch {
        return [clip.id, { label: fileName.replace(/\.md$/i, ''), missing: true }];
      }
    }),
  );
  store.patch({ clipInfo: Object.fromEntries(entries) });
}

export async function saveProject(store: AppStore): Promise<boolean> {
  try {
    await store.storage.writeText(PROJECT_FILE, serializeProject(store.state.project));
  } catch (e) {
    store.notify(`儲存失敗：${errMsg(e)}`);
    return false;
  }
  store.patch({ unsaved: false, message: null });
  return true;
}

export function errMsg(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}
