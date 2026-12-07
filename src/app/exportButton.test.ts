import { describe, it, expect, vi } from 'vitest';
import { MemoryStorage } from '../storage/memoryStorage';
import { createProject } from './projectCommands';
import { createDraft } from './draft';
import { createFromTemplate } from './storyboardCommands';
import { runExport, SCRIPT_JSON_PATH, SCRIPT_MD_PATH } from './scriptCommands';

const clean = { isDirty: () => false, saveIfDirty: async () => null };

describe('export button', () => {
  // spectra-scenario: ai-script-export / Export with a missing storyboard file
  it('saves, exports and reports the missing file', async () => {
    const s = new MemoryStorage();
    const r = await createProject(s, 't');
    if (!r.ok) throw new Error(r.error);
    for (const start of [0, 10, 20]) {
      r.store.patch({ playhead: start });
      await createFromTemplate(r.store);
    }
    r.store.state.project.clips[2].mdPath = 'storyboards/gone.md';
    const saveDraft = vi.fn(async () => true);
    await runExport(r.store, clean, saveDraft);
    expect(saveDraft).not.toHaveBeenCalled();
    expect(r.store.state.unsaved).toBe(false);
    expect(r.store.state.message).toBe('已匯出 script.md 與 script.json（3 個分鏡，1 個檔案遺失）');
  });

  // spectra-scenario: ai-script-export / Export a draft and cancel the picker
  it('writes nothing when the draft is not saved', async () => {
    const r = await createDraft();
    if (!r.ok) throw new Error(r.error);
    await runExport(r.store, clean, async () => false);
    expect(r.store.draft).toBe(true);
    expect(await r.store.storage.exists(SCRIPT_MD_PATH)).toBe(false);
    expect(await r.store.storage.exists(SCRIPT_JSON_PATH)).toBe(false);
  });
});
