import { saveProject } from './projectCommands';
import type { AppStore } from './store';
import type { SaveOutcome } from './editorCommands';

export interface EditorLike {
  isDirty(): boolean;
  saveIfDirty(): Promise<SaveOutcome | null>;
}

export interface SaveAllResult {
  storyboard: SaveOutcome | null;
  project: boolean | null;
}

/**
 * Ctrl+S: writes the open storyboard .md when it has unsaved edits, and the project file when the
 * project is unsaved. Each is independent, so declining one does not block the other.
 */
export async function saveAll(store: AppStore, editor: EditorLike): Promise<SaveAllResult> {
  const storyboard = editor.isDirty() ? await editor.saveIfDirty() : null;
  const project = store.state.unsaved ? await saveProject(store) : null;
  return { storyboard, project };
}
