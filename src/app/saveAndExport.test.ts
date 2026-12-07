import { describe, it, expect } from 'vitest';
import { MemoryStorage } from '../storage/memoryStorage';
import { PROJECT_FILE } from '../model/project';
import { createProject } from './projectCommands';
import { createFromTemplate } from './storyboardCommands';
import { openEditor, saveEditor } from './editorCommands';
import { saveAndExport, SCRIPT_JSON_PATH, SCRIPT_MD_PATH } from './scriptCommands';

const clean = { isDirty: () => false, saveIfDirty: async () => null };

async function setup() {
  const s = new MemoryStorage();
  const r = await createProject(s, 't');
  if (!r.ok) throw new Error(r.error);
  await createFromTemplate(r.store);
  return { s, store: r.store };
}

describe('saveAndExport', () => {
  // spectra-scenario: ai-script-export / Moving a clip and saving updates the script
  it('writes the moved start to both files', async () => {
    const { s, store } = await setup();
    store.mutateProject((p) => Object.assign(p.clips[0], { start: 20, end: 25 }));
    await saveAndExport(store, clean);
    expect(JSON.parse(await s.readText(PROJECT_FILE)).clips[0].start).toBe(20);
    expect(JSON.parse(await s.readText(SCRIPT_JSON_PATH)).clips[0].start).toBe(20);
  });

  // spectra-scenario: ai-script-export / Save with nothing unsaved picks up an external edit
  it('exports even when nothing is unsaved', async () => {
    const { s, store } = await setup();
    await saveAndExport(store, clean);
    await s.writeText('storyboards/S01.md', '外部改寫的本文');
    const r = await saveAndExport(store, clean);
    expect(r.save.project).toBeNull();
    expect(await s.readText(SCRIPT_MD_PATH)).toContain('外部改寫的本文');
  });

  // spectra-scenario: ai-script-export / Project file write fails
  it('writes no script when the project file cannot be written', async () => {
    const { s, store } = await setup();
    store.mutateProject((p) => (p.title = 'x'));
    const orig = s.writeText.bind(s);
    s.writeText = async (p, t) => {
      if (p === PROJECT_FILE) throw new Error('磁碟錯誤');
      return orig(p, t);
    };
    const r = await saveAndExport(store, clean);
    expect(r.script).toBeNull();
    expect(store.state.message).toBe('儲存失敗：磁碟錯誤');
    expect(await s.exists(SCRIPT_MD_PATH)).toBe(false);
    expect(await s.exists(SCRIPT_JSON_PATH)).toBe(false);
  });

  // spectra-scenario: ai-script-export / Script file cannot be written
  it('keeps the project saved when a script write fails', async () => {
    const { s, store } = await setup();
    store.mutateProject((p) => (p.title = 'x'));
    const orig = s.writeText.bind(s);
    s.writeText = async (p, t) => {
      if (p === SCRIPT_JSON_PATH) throw new Error('權限被撤銷');
      return orig(p, t);
    };
    await saveAndExport(store, clean);
    expect(store.state.unsaved).toBe(false);
    expect(store.state.message).toBe('腳本匯出失敗：權限被撤銷');
  });

  // spectra-scenario: ai-script-export / Editor save button leaves the scripts alone
  it('is not triggered by the editor save', async () => {
    const { s, store } = await setup();
    const session = (await openEditor(store, store.state.project.clips[0].id))!;
    session.body = '新';
    expect(await saveEditor(store, session, () => true)).toBe('saved');
    expect(await s.exists(SCRIPT_MD_PATH)).toBe(false);
    expect(await s.exists(SCRIPT_JSON_PATH)).toBe(false);
  });
});
