import { describe, it, expect } from 'vitest';
import { MemoryStorage } from '../storage/memoryStorage';
import { createProject } from './projectCommands';
import { importMdFiles } from './storyboardCommands';
import { openEditor, saveEditor, isDirty, type EditorSession } from './editorCommands';
import { saveAll } from './saveShortcut';
import { PROJECT_FILE } from '../model/project';

async function setup() {
  const s = new MemoryStorage();
  const r = await createProject(s, 't');
  if (!r.ok) throw new Error(r.error);
  const store = r.store;
  await importMdFiles(store, [new File(['舊'], 'a.md')], { trackId: store.state.project.tracks[0].id, start: 0 });
  store.patch({ unsaved: false });
  const session: EditorSession = (await openEditor(store, store.state.project.clips[0].id))!;
  const editor = {
    isDirty: () => isDirty(session),
    saveIfDirty: async () => (isDirty(session) ? saveEditor(store, session, () => true) : null),
  };
  const writes: string[] = [];
  const orig = s.writeText.bind(s);
  s.writeText = async (p, t) => {
    writes.push(p);
    return orig(p, t);
  };
  return { s, store, session, editor, writes };
}

describe('saveAll (Ctrl+S)', () => {
  const cases: Array<[string, boolean, boolean, string[]]> = [
    ['nothing unsaved', false, false, []],
    ['only the storyboard is edited', true, false, ['storyboards/a.md']],
    ['only the project is unsaved', false, true, [PROJECT_FILE]],
    ['both are unsaved', true, true, ['storyboards/a.md', PROJECT_FILE]],
  ];
  for (const [name, mdEdited, projectUnsaved, expected] of cases) {
    // spectra-scenario: storyboard-editor / Save back to the Markdown file (Ctrl+S also saves the project)
    it(name, async () => {
      const { store, session, editor, writes } = await setup();
      if (mdEdited) session.body = '新';
      if (projectUnsaved) store.mutateProject((p) => (p.title = '改名'));
      await saveAll(store, editor);
      expect(writes).toEqual(expected);
      expect(store.state.unsaved).toBe(false);
      expect(isDirty(session)).toBe(false);
    });
  }

  it('saves the project even when the storyboard overwrite is declined', async () => {
    const { s, store, session, writes } = await setup();
    session.body = '新';
    store.mutateProject((p) => (p.title = '改名'));
    await s.writeText(session.path, '外部改寫');
    writes.length = 0;
    const editor = {
      isDirty: () => isDirty(session),
      saveIfDirty: () => saveEditor(store, session, () => false),
    };
    const r = await saveAll(store, editor);
    expect(r.storyboard).toBe('cancelled');
    expect(r.project).toBe(true);
    expect(writes).toEqual([PROJECT_FILE]);
  });
});
