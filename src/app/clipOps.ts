import { newId } from '../model/id';
import type { Clip } from '../model/project';
import { round3 } from '../model/round';
import { parseMd, setFrontmatterValue } from '../md/frontmatter';
import { nextStoryboardId } from '../md/naming';
import { MIN_LEN, NO_SPACE, canPlace } from '../timeline/ops';
import { errMsg, refreshClipInfo } from './projectCommands';
import { STORYBOARD_DIR, timelineLimit } from './storyboardCommands';
import type { SaveOutcome } from './editorCommands';
import type { AppStore } from './store';

export const NO_CLIP_TO_SPLIT = '播放頭下沒有可切開的分鏡';
export const SPLIT_TOO_SHORT = '切開後長度不足 0.5 秒';

export interface ClipEditor {
  isDirty(): boolean;
  currentClipId(): string | null;
  saveIfDirty(): Promise<SaveOutcome | null>;
}

const busy = new WeakSet<AppStore>();

/** Runs one file-creating clip operation at a time; a second trigger meanwhile does nothing. */
async function exclusive(store: AppStore, run: () => Promise<number>): Promise<number> {
  if (busy.has(store)) return 0;
  busy.add(store);
  try {
    return await run();
  } finally {
    busy.delete(store);
  }
}

/** Unsaved editor text of a source clip has to be on disk before it is copied. */
async function saveSources(editor: ClipEditor, sourceIds: string[]): Promise<boolean> {
  const open = editor.currentClipId();
  if (!open || !sourceIds.includes(open) || !editor.isDirty()) return true;
  return (await editor.saveIfDirty()) === 'saved';
}

/** The source text of each clip, or null (with a message) when a file is missing. */
async function readSource(store: AppStore, clip: Clip): Promise<string | null> {
  try {
    return await store.storage.readText(clip.mdPath);
  } catch {
    store.notify(`檔案遺失：${clip.mdPath}`);
    return null;
  }
}

/** Writes a copy of a storyboard under the next free S<NN>.md and returns its path. */
async function writeCopy(store: AppStore, text: string): Promise<string> {
  const sid = nextStoryboardId(await store.storage.list(STORYBOARD_DIR));
  const path = `${STORYBOARD_DIR}/${sid}.md`;
  // only a valid frontmatter with an id is rewritten; anything else is copied as it is
  const data = parseMd(text).data;
  await store.storage.writeText(path, data && 'id' in data ? setFrontmatterValue(text, 'id', sid) : text);
  return path;
}

/** Splits the selected clips under the playhead (every clip under it when none is selected). */
export function splitAtPlayhead(store: AppStore, editor: ClipEditor): Promise<number> {
  return exclusive(store, async () => {
    const { project, selectedClipIds } = store.state;
    const at = round3(store.state.playhead);
    const under = project.clips.filter(
      (c) => c.start < at && at < c.end && (selectedClipIds.length === 0 || selectedClipIds.includes(c.id)),
    );
    if (under.length === 0) {
      store.notify(NO_CLIP_TO_SPLIT);
      return 0;
    }
    const long = (a: number, b: number) => round3(b - a) >= MIN_LEN;
    const eligible = under.filter((c) => long(c.start, at) && long(at, c.end));
    if (eligible.length < under.length) store.notify(SPLIT_TOO_SHORT);
    if (!(await saveSources(editor, eligible.map((c) => c.id)))) return 0;

    const parts: Array<{ sourceId: string; clip: Clip }> = [];
    try {
      for (const source of eligible) {
        const text = await readSource(store, source);
        if (text === null) continue;
        const mdPath = await writeCopy(store, text);
        parts.push({ sourceId: source.id, clip: { id: newId(), trackId: source.trackId, mdPath, start: at, end: source.end } });
      }
    } catch (e) {
      store.notify(`建立失敗：${errMsg(e)}`);
      return 0;
    }
    if (parts.length === 0) return 0;
    store.mutateProject((p) => {
      for (const { sourceId, clip } of parts) {
        const source = p.clips.find((c) => c.id === sourceId);
        if (!source) continue;
        source.end = at;
        p.clips.push(clip);
      }
    });
    await refreshClipInfo(store);
    return parts.length;
  });
}

export interface CopyPlacement {
  sourceId: string;
  /** Undefined when the drop would fall outside the track list. */
  trackId: string | undefined;
  start: number;
  end: number;
}

/** Creates a copy of each source clip at its placement: all of them, or none. */
export function duplicateClips(store: AppStore, editor: ClipEditor, placements: CopyPlacement[]): Promise<number> {
  return exclusive(store, async () => {
    const fits = () => canPlace(store.state.project.clips, placements, timelineLimit(store));
    if (!fits()) {
      store.notify(NO_SPACE);
      return 0;
    }
    if (!(await saveSources(editor, placements.map((p) => p.sourceId)))) return 0;
    const copies: Clip[] = [];
    try {
      // every source is read before the first file is written
      const texts: string[] = [];
      for (const { sourceId } of placements) {
        const source = store.state.project.clips.find((c) => c.id === sourceId);
        const text = source ? await readSource(store, source) : null;
        if (text === null) return 0;
        texts.push(text);
      }
      for (const [i, p] of placements.entries()) {
        const mdPath = await writeCopy(store, texts[i]);
        copies.push({ id: newId(), trackId: p.trackId!, mdPath, start: round3(p.start), end: round3(p.end) });
      }
    } catch (e) {
      store.notify(`建立失敗：${errMsg(e)}`);
      return 0;
    }
    // the timeline can have changed while the files were being written
    if (!fits()) {
      store.notify(NO_SPACE);
      return 0;
    }
    store.mutateProject((p) => p.clips.push(...copies));
    store.patch({ selectedClipIds: copies.map((c) => c.id), selectedTrackId: copies[0].trackId });
    await refreshClipInfo(store);
    return copies.length;
  });
}
