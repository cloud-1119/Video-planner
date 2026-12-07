import { NotFoundError } from '../storage/storage';
import { buildScript, renderScriptJson, renderScriptMd } from '../script/build';
import { errMsg } from './projectCommands';
import { saveAll, type EditorLike, type SaveAllResult } from './saveShortcut';
import type { AppStore } from './store';

export const SCRIPT_MD_PATH = 'script.md';
export const SCRIPT_JSON_PATH = 'script.json';
const FAILED = '腳本匯出失敗：';

export type ExportResult = { ok: true; clips: number; missing: number } | { ok: false; error: string };

/** Writes script.md and script.json from the current project and the .md files on disk. */
export async function exportScripts(store: AppStore): Promise<ExportResult> {
  try {
    // Snapshot: clips added while the files are being read must not show up as missing.
    const project = structuredClone(store.state.project);
    const files = Object.fromEntries(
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
    const data = buildScript(project, files);
    await store.storage.writeText(SCRIPT_MD_PATH, renderScriptMd(data));
    await store.storage.writeText(SCRIPT_JSON_PATH, renderScriptJson(data));
    if (store.state.message?.startsWith(FAILED)) store.notify(null);
    return { ok: true, clips: data.clips.length, missing: data.clips.filter((c) => c.missing).length };
  } catch (e) {
    store.notify(`${FAILED}${errMsg(e)}`);
    return { ok: false, error: errMsg(e) };
  }
}

export function exportNotice(r: { clips: number; missing: number }): string {
  const missing = r.missing > 0 ? `，${r.missing} 個檔案遺失` : '';
  return `已匯出 script.md 與 script.json（${r.clips} 個分鏡${missing}）`;
}

/** Save button / Ctrl+S: save everything, then refresh the scripts unless the project write failed. */
export async function saveAndExport(
  store: AppStore, editor: EditorLike,
): Promise<{ save: SaveAllResult; script: ExportResult | null }> {
  const save = await saveAll(store, editor);
  return { save, script: save.project === false ? null : await exportScripts(store) };
}

/** "匯出 AI 腳本": a draft is saved into a folder first, then save + export + a result message. */
export async function runExport(store: AppStore, editor: EditorLike, saveDraft: () => Promise<boolean>): Promise<void> {
  if (store.draft && !(await saveDraft())) return;
  const { save, script } = await saveAndExport(store, editor);
  // A failed storyboard save already shows its own message; don't cover it.
  if (script?.ok && save.storyboard !== 'failed') store.notify(exportNotice(script));
}
