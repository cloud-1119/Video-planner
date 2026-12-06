import { parseMd, writeMd } from '../md/frontmatter';
import { refreshClipInfo, errMsg } from './projectCommands';
import type { AppStore } from './store';

export const FRONTMATTER_ERROR_NOTE = 'frontmatter 格式錯誤，存檔時將保留原文';
export const OVERWRITE_QUESTION = '檔案已在外部被修改，要覆蓋嗎？';

export interface EditorSession {
  clipId: string;
  path: string;
  /** File text as read when the editor opened (or last saved). */
  original: string;
  lastModified: number;
  baseTitle: string;
  baseBody: string;
  title: string;
  body: string;
  frontmatterError: boolean;
}

export const isDirty = (s: EditorSession) => s.title !== s.baseTitle || s.body !== s.baseBody;

function load(clipId: string, path: string, text: string, lastModified: number): EditorSession {
  const parsed = parseMd(text);
  const title = typeof parsed.data?.title === 'string' ? parsed.data.title : '';
  const body = parsed.frontmatterError ? (parsed.rest ?? '') : parsed.body;
  return {
    clipId, path, original: text, lastModified,
    baseTitle: title, baseBody: body, title, body, frontmatterError: parsed.frontmatterError,
  };
}

/** Reads the clip's file from disk. Returns null (with a message) when the file is missing. */
export async function openEditor(store: AppStore, clipId: string): Promise<EditorSession | null> {
  const clip = store.state.project.clips.find((c) => c.id === clipId);
  if (!clip) return null;
  try {
    const file = await store.storage.getFile(clip.mdPath);
    return load(clipId, clip.mdPath, await file.text(), file.lastModified);
  } catch {
    store.notify(`檔案遺失：${clip.mdPath}`);
    return null;
  }
}

export type SaveOutcome = 'saved' | 'cancelled' | 'failed';

export async function saveEditor(
  store: AppStore, session: EditorSession, confirmOverwrite: () => boolean,
): Promise<SaveOutcome> {
  try {
    const current = await store.storage.getFile(session.path);
    if (current.lastModified !== session.lastModified && !confirmOverwrite()) return 'cancelled';
    const next = writeMd(await current.text(), { title: session.title, body: session.body });
    await store.storage.writeText(session.path, next);
    const written = await store.storage.getFile(session.path);
    session.original = next;
    session.lastModified = written.lastModified;
    session.baseTitle = session.title;
    session.baseBody = session.body;
  } catch (e) {
    store.notify(`儲存失敗：${errMsg(e)}`);
    return 'failed';
  }
  await refreshClipInfo(store);
  return 'saved';
}

export type UnsavedChoice = 'save' | 'discard' | 'cancel';

/** Decides whether the editor may be replaced or closed. */
export async function resolveUnsaved(
  session: EditorSession | null,
  ask: () => Promise<UnsavedChoice>,
  save: () => Promise<SaveOutcome>,
): Promise<boolean> {
  if (!session || !isDirty(session)) return true;
  const choice = await ask();
  if (choice === 'cancel') return false;
  if (choice === 'discard') return true;
  return (await save()) === 'saved';
}
