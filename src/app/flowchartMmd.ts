import { renderMermaid } from '../flowchart/mermaid';
import { buildFlowchart, nodeInfoFromText, type FlowchartModel } from '../flowchart/model';
import { readClipFiles } from './clipFiles';
import { errMsg } from './projectCommands';
import type { AppStore } from './store';

export const FLOWCHART_MMD_PATH = 'exports/flowchart.mmd';
export const FLOWCHART_FAILED = '流程圖匯出失敗：';

export type FlowchartResult = { ok: true } | { ok: false; error: string };

export function flowchartFailure(store: AppStore, e: unknown): FlowchartResult {
  store.notify(`${FLOWCHART_FAILED}${errMsg(e)}`);
  return { ok: false, error: errMsg(e) };
}

/** The flowchart as of now: current timeline plus the .md files on disk. */
export async function readFlowchart(store: AppStore): Promise<FlowchartModel> {
  const project = structuredClone(store.state.project);
  const files = await readClipFiles(store, project);
  const info = Object.fromEntries(
    project.clips.map((c) => [c.id, nodeInfoFromText(files[c.mdPath], c.mdPath.split('/').pop()!)]),
  );
  return buildFlowchart(project, info);
}

export async function exportFlowchartMmd(store: AppStore): Promise<FlowchartResult> {
  try {
    await store.storage.writeText(FLOWCHART_MMD_PATH, renderMermaid(await readFlowchart(store)));
    if (store.state.message?.startsWith(FLOWCHART_FAILED)) store.notify(null);
    return { ok: true };
  } catch (e) {
    return flowchartFailure(store, e);
  }
}
