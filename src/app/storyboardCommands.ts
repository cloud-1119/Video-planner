import { newId } from '../model/id';
import { instantiateTemplate, DEFAULT_TEMPLATE, TEMPLATE_PATH } from '../md/template';
import { nextStoryboardId } from '../md/naming';
import { NO_SPACE, drawnLength, placeClip } from '../timeline/ops';
import { refreshClipInfo, errMsg } from './projectCommands';
import type { AppStore } from './store';

export const STORYBOARD_DIR = 'storyboards';

export interface Target {
  trackId: string;
  start: number;
}

function defaultTarget(store: AppStore): Target {
  const { selectedTrackId, project, playhead } = store.state;
  const trackId =
    selectedTrackId && project.tracks.some((t) => t.id === selectedTrackId)
      ? selectedTrackId
      : project.tracks[0].id;
  return { trackId, start: playhead };
}

export function timelineLimit(store: AppStore): number {
  const { project } = store.state;
  return drawnLength(project.audio?.duration ?? null, project.clips);
}

export function addTrack(store: AppStore): string {
  const used = new Set(
    store.state.project.tracks.map((t) => /^分鏡 (\d+)$/.exec(t.name)).filter(Boolean).map((m) => Number(m![1])),
  );
  let n = 1;
  while (used.has(n)) n++;
  const id = newId();
  store.mutateProject((p) => p.tracks.push({ id, name: `分鏡 ${n}` }));
  return id;
}

export function renameTrack(store: AppStore, trackId: string, name: string): void {
  const trimmed = name.trim();
  if (!trimmed) return;
  store.mutateProject((p) => {
    const t = p.tracks.find((x) => x.id === trackId);
    if (t) t.name = trimmed;
  });
}

/** Deletes a track. Clips on it leave the project; their .md files stay on disk. */
export function deleteTrack(store: AppStore, trackId: string, confirm: () => boolean): boolean {
  const { project } = store.state;
  if (project.tracks.length <= 1) {
    store.notify('至少需要保留一條分鏡軌');
    return false;
  }
  const clipCount = project.clips.filter((c) => c.trackId === trackId).length;
  if (clipCount > 0 && !confirm()) return false;
  store.mutateProject((p) => {
    p.tracks = p.tracks.filter((t) => t.id !== trackId);
    p.clips = p.clips.filter((c) => c.trackId !== trackId);
  });
  const { selectedTrackId, selectedClipIds, project: after } = store.state;
  store.patch({
    selectedTrackId: selectedTrackId === trackId ? after.tracks[0].id : selectedTrackId,
    selectedClipIds: selectedClipIds.filter((id) => after.clips.some((c) => c.id === id)),
  });
  return true;
}

/** Removes the clips in one undo step; their .md files stay on disk. */
export function deleteClips(store: AppStore, clipIds: string[]): void {
  store.mutateProject((p) => {
    p.clips = p.clips.filter((c) => !clipIds.includes(c.id));
  });
  store.patch({ selectedClipIds: store.state.selectedClipIds.filter((id) => !clipIds.includes(id)) });
}

/** Imports .md files as clips. Returns the number of clips added. */
export async function importMdFiles(store: AppStore, files: File[], target?: Target): Promise<number> {
  let { trackId, start } = target ?? defaultTarget(store);
  let added = 0;
  for (const file of files) {
    if (!/\.md$/i.test(file.name)) {
      store.notify('只接受 .md 檔');
      continue;
    }
    const place = placeClip(store.state.project.clips, trackId, start, timelineLimit(store));
    if (!place.ok) {
      store.notify(NO_SPACE);
      break;
    }
    try {
      const mdPath = await store.storage.copyIn(file, STORYBOARD_DIR);
      const id = newId();
      store.mutateProject((p) => p.clips.push({ id, trackId, mdPath, start: place.start, end: place.end }));
      store.patch({ selectedClipIds: [id], selectedTrackId: trackId });
      start = place.end;
      added++;
    } catch (e) {
      store.notify(`匯入失敗：${errMsg(e)}`);
      break;
    }
  }
  if (added > 0) await refreshClipInfo(store);
  return added;
}

/** Creates S<NN>.md from the project's template and places it as a clip. Returns the clip id or null. */
export async function createFromTemplate(store: AppStore, target?: Target): Promise<string | null> {
  const { trackId, start } = target ?? defaultTarget(store);
  const place = placeClip(store.state.project.clips, trackId, start, timelineLimit(store));
  if (!place.ok) {
    store.notify(NO_SPACE);
    return null;
  }
  try {
    const template = (await store.storage.exists(TEMPLATE_PATH))
      ? await store.storage.readText(TEMPLATE_PATH)
      : DEFAULT_TEMPLATE;
    const sid = nextStoryboardId(await store.storage.list(STORYBOARD_DIR));
    const mdPath = `${STORYBOARD_DIR}/${sid}.md`;
    await store.storage.writeText(mdPath, instantiateTemplate(template, sid));
    const id = newId();
    store.mutateProject((p) => p.clips.push({ id, trackId, mdPath, start: place.start, end: place.end }));
    store.patch({ selectedClipIds: [id], selectedTrackId: trackId });
    await refreshClipInfo(store);
    return id;
  } catch (e) {
    store.notify(`建立失敗：${errMsg(e)}`);
    return null;
  }
}
