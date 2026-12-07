import { describe, it, expect } from 'vitest';
import { MemoryStorage } from '../storage/memoryStorage';
import { PROJECT_FILE } from '../model/project';
import { buildScript, renderScriptJson, renderScriptMd } from '../script/build';
import { createProject } from './projectCommands';
import { createFromTemplate } from './storyboardCommands';
import { exportNotice, exportScripts, SCRIPT_JSON_PATH, SCRIPT_MD_PATH } from './scriptCommands';

async function setup() {
  const s = new MemoryStorage();
  const r = await createProject(s, 't');
  if (!r.ok) throw new Error(r.error);
  const store = r.store;
  for (const start of [0, 10, 20]) {
    store.patch({ playhead: start });
    await createFromTemplate(store);
  }
  return { s, store };
}

describe('exportScripts', () => {
  it('writes both files from the project and the .md files', async () => {
    const { s, store } = await setup();
    expect(await exportScripts(store)).toEqual({ ok: true, clips: 3, missing: 0 });
    const files: Record<string, string> = {};
    for (const c of store.state.project.clips) files[c.mdPath] = await s.readText(c.mdPath);
    const data = buildScript(store.state.project, files);
    expect(await s.readText(SCRIPT_MD_PATH)).toBe(renderScriptMd(data));
    expect(await s.readText(SCRIPT_JSON_PATH)).toBe(renderScriptJson(data));
  });

  it('counts a missing storyboard file', async () => {
    const { store } = await setup();
    store.state.project.clips[2].mdPath = 'storyboards/gone.md';
    expect(await exportScripts(store)).toEqual({ ok: true, clips: 3, missing: 1 });
  });

  // spectra-scenario: ai-script-export / Script file cannot be written
  it('reports a write failure', async () => {
    const { s, store } = await setup();
    const orig = s.writeText.bind(s);
    s.writeText = async (p, t) => {
      if (p === SCRIPT_JSON_PATH) throw new Error('權限被撤銷');
      return orig(p, t);
    };
    expect(await exportScripts(store)).toEqual({ ok: false, error: '權限被撤銷' });
    expect(store.state.message).toBe('腳本匯出失敗：權限被撤銷');
    expect(await s.exists(PROJECT_FILE)).toBe(true);
  });

  it('words the notice with and without missing files', () => {
    expect(exportNotice({ clips: 3, missing: 0 })).toBe('已匯出 script.md 與 script.json（3 個分鏡）');
    expect(exportNotice({ clips: 3, missing: 1 })).toBe('已匯出 script.md 與 script.json（3 個分鏡，1 個檔案遺失）');
  });
});

describe('exportScripts edge cases', () => {
  it('fails instead of reporting a missing file when a read errors', async () => {
    const { s, store } = await setup();
    s.readText = async () => { throw new Error('檔案被鎖定'); };
    expect(await exportScripts(store)).toEqual({ ok: false, error: '檔案被鎖定' });
    expect(await s.exists(SCRIPT_MD_PATH)).toBe(false);
  });
  it('clears an earlier export failure message', async () => {
    const { store } = await setup();
    store.notify('腳本匯出失敗：x');
    await exportScripts(store);
    expect(store.state.message).toBeNull();
  });
  it('does not count a clip added while reading as missing', async () => {
    const { s, store } = await setup();
    const read = s.readText.bind(s);
    let added = false;
    s.readText = async (p) => {
      if (!added) {
        added = true;
        store.state.project.clips.push({ ...store.state.project.clips[0], id: 'late', mdPath: 'late.md', start: 40, end: 41 });
      }
      return read(p);
    };
    expect(await exportScripts(store)).toEqual({ ok: true, clips: 3, missing: 0 });
  });
});
