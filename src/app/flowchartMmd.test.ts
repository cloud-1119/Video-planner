import { describe, it, expect } from 'vitest';
import { MemoryStorage } from '../storage/memoryStorage';
import { PROJECT_FILE } from '../model/project';
import { createProject } from './projectCommands';
import { createFromTemplate } from './storyboardCommands';
import { openEditor, saveEditor } from './editorCommands';
import { runExport, saveAndExport } from './scriptCommands';
import { FLOWCHART_MMD_PATH, FLOWCHART_PNG_PATH, FLOWCHART_SVG_PATH } from './flowchartCommands';

const clean = { isDirty: () => false, saveIfDirty: async () => null };

async function setup() {
  const s = new MemoryStorage();
  const r = await createProject(s, 't');
  if (!r.ok) throw new Error(r.error);
  for (const start of [0, 10]) {
    r.store.patch({ playhead: start });
    await createFromTemplate(r.store);
  }
  return { s, store: r.store };
}
const failOn = (s: MemoryStorage, path: string, message: string) => {
  const orig = s.writeText.bind(s);
  s.writeText = async (p, t) => {
    if (p === path) throw new Error(message);
    return orig(p, t);
  };
  return () => (s.writeText = orig);
};

describe('mermaid file on save', () => {
  // spectra-scenario: flowchart-export / Ctrl+S updates only the Mermaid file
  it('writes the new order and no images', async () => {
    const { s, store } = await setup();
    store.mutateProject((p) => Object.assign(p.clips[0], { start: 20, end: 25 }));
    await saveAndExport(store, clean);
    const mmd = await s.readText(FLOWCHART_MMD_PATH);
    expect(mmd.indexOf('00:10.000')).toBeLessThan(mmd.indexOf('00:20.000'));
    expect(mmd).toContain('n1 --> n2');
    expect(await s.exists(FLOWCHART_SVG_PATH)).toBe(false);
    expect(await s.exists(FLOWCHART_PNG_PATH)).toBe(false);
  });

  // spectra-scenario: flowchart-export / Mermaid file cannot be written
  it('reports a write failure, keeps the save and clears the message later', async () => {
    const { s, store } = await setup();
    const restore = failOn(s, FLOWCHART_MMD_PATH, '權限被撤銷');
    store.mutateProject((p) => (p.title = 'x'));
    await runExport(store, clean, async () => true);
    expect(store.state.message).toBe('流程圖匯出失敗：權限被撤銷');
    expect(store.state.unsaved).toBe(false);
    restore();
    await saveAndExport(store, clean);
    expect(store.state.message).toBeNull();
  });

  it('is not written when the project file fails or by the editor save', async () => {
    const { s, store } = await setup();
    const session = (await openEditor(store, store.state.project.clips[0].id))!;
    session.body = '新';
    await saveEditor(store, session, () => true);
    expect(await s.exists(FLOWCHART_MMD_PATH)).toBe(false);
    failOn(s, PROJECT_FILE, '磁碟錯誤');
    store.mutateProject((p) => (p.title = 'x'));
    await saveAndExport(store, clean);
    expect(await s.exists(FLOWCHART_MMD_PATH)).toBe(false);
  });
});
