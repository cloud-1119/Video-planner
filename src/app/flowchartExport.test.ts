import { describe, it, expect, vi } from 'vitest';
import { MemoryStorage } from '../storage/memoryStorage';
import { PROJECT_FILE } from '../model/project';
import { createProject } from './projectCommands';
import { createDraft } from './draft';
import { createFromTemplate } from './storyboardCommands';
import { FLOWCHART_MMD_PATH, FLOWCHART_PNG_PATH, FLOWCHART_SVG_PATH, runFlowchartExport } from './flowchartCommands';

const clean = { isDirty: () => false, saveIfDirty: async () => null };
const NOTICE = '已匯出 exports/flowchart.svg、flowchart.png 與 flowchart.mmd';

async function setup() {
  const s = new MemoryStorage();
  const r = await createProject(s, 't');
  if (!r.ok) throw new Error(r.error);
  await createFromTemplate(r.store);
  return { s, store: r.store };
}
const png = () => vi.fn(async (_svg: string, _w: number, _h: number) => new Blob(['PNG']));

describe('export flowchart', () => {
  // spectra-scenario: flowchart-export / Export from a saved project
  it('writes the three files and reports it', async () => {
    const { s, store } = await setup();
    const rasterize = png();
    await runFlowchartExport(store, clean, async () => true, rasterize);
    for (const p of [FLOWCHART_SVG_PATH, FLOWCHART_PNG_PATH, FLOWCHART_MMD_PATH]) expect(await s.exists(p)).toBe(true);
    const [svg, width, height] = rasterize.mock.calls[0];
    expect(svg).toBe(await s.readText(FLOWCHART_SVG_PATH));
    expect(svg).toContain(`width="${width}" height="${height}"`);
    expect(store.state.message).toBe(NOTICE);
    expect(store.state.unsaved).toBe(false);
  });

  // spectra-scenario: flowchart-export / Export a draft and cancel the picker
  it('writes nothing when the draft is not saved', async () => {
    const r = await createDraft();
    if (!r.ok) throw new Error(r.error);
    await runFlowchartExport(r.store, clean, async () => false, png());
    expect(r.store.draft).toBe(true);
    expect(await r.store.storage.exists('exports')).toBe(false);
  });

  it('keeps the SVG but writes no PNG when conversion fails', async () => {
    const { s, store } = await setup();
    await runFlowchartExport(store, clean, async () => true, async () => { throw new Error('畫布太大'); });
    expect(await s.exists(FLOWCHART_SVG_PATH)).toBe(true);
    expect(await s.exists(FLOWCHART_PNG_PATH)).toBe(false);
    expect(store.state.message).toBe('流程圖匯出失敗：畫布太大');
  });

  it('writes no image when the project file cannot be written', async () => {
    const { s, store } = await setup();
    const orig = s.writeText.bind(s);
    s.writeText = async (p, t) => {
      if (p === PROJECT_FILE) throw new Error('磁碟錯誤');
      return orig(p, t);
    };
    store.mutateProject((p) => (p.title = 'x'));
    await runFlowchartExport(store, clean, async () => true, png());
    expect(await s.exists('exports')).toBe(false);
    expect(store.state.message).toBe('儲存失敗：磁碟錯誤');
  });
});
