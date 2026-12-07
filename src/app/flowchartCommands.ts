import { renderFlowchartSvg } from '../flowchart/svg';
import { flowchartFailure, readFlowchart } from './flowchartMmd';
import type { EditorLike } from './saveShortcut';
import { saveAndExport } from './scriptCommands';
import type { AppStore } from './store';

export { exportFlowchartMmd, FLOWCHART_MMD_PATH } from './flowchartMmd';

export const FLOWCHART_SVG_PATH = 'exports/flowchart.svg';
export const FLOWCHART_PNG_PATH = 'exports/flowchart.png';
const NOTICE = '已匯出 exports/flowchart.svg、flowchart.png 與 flowchart.mmd';

/** Turns an SVG of the given size into a PNG. */
export type Rasterize = (svg: string, width: number, height: number) => Promise<Blob>;

/** "匯出流程圖": save as usual (which writes the .mmd), then write the SVG and the PNG. */
export async function runFlowchartExport(
  store: AppStore, editor: EditorLike, saveDraft: () => Promise<boolean>, rasterize: Rasterize,
): Promise<void> {
  if (store.draft && !(await saveDraft())) return;
  const { save, script, flowchart } = await saveAndExport(store, editor);
  if (save.project === false) return;
  try {
    const { svg, width, height } = renderFlowchartSvg(await readFlowchart(store));
    await store.storage.writeText(FLOWCHART_SVG_PATH, svg);
    await store.storage.writeBlob(FLOWCHART_PNG_PATH, await rasterize(svg, width, height));
  } catch (e) {
    flowchartFailure(store, e);
    return;
  }
  // Don't cover an error message from an earlier step with the success notice.
  if (script?.ok && flowchart?.ok && save.storyboard !== 'failed') store.notify(NOTICE);
}
