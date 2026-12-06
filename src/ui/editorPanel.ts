import {
  FRONTMATTER_ERROR_NOTE, OVERWRITE_QUESTION, isDirty, openEditor, resolveUnsaved, saveEditor,
  type EditorSession, type SaveOutcome,
} from '../app/editorCommands';
import type { AppStore } from '../app/store';
import { askSaveDiscardCancel } from './dialog';
import { formatTime } from './timeFormat';

export type EditorField = HTMLInputElement | HTMLTextAreaElement;

export interface EditorPanel {
  el: HTMLElement;
  /** Container for extra controls (voice input). */
  bar: HTMLElement;
  open(clipId: string): Promise<void>;
  close(): Promise<boolean>;
  /** Saves the open session when it has unsaved edits. Resolves null when there was nothing to save. */
  saveIfDirty(): Promise<SaveOutcome | null>;
  isDirty(): boolean;
  currentClipId(): string | null;
  /** Asks about unsaved edits when one of `clipIds` is open in the editor. */
  guardRemoval(clipIds: string[]): Promise<boolean>;
  /** The field that last held focus (title or body). */
  activeField(): EditorField;
  /** Marks the session edited after programmatic text insertion. */
  syncFromFields(): void;
  destroy(): void;
}

export function createEditorPanel(store: AppStore, el: HTMLElement): EditorPanel {
  let session: EditorSession | null = null;

  el.innerHTML = '';
  el.hidden = true;
  const head = document.createElement('div');
  head.className = 'editor__head';
  const labelEl = document.createElement('span');
  labelEl.className = 'editor__label';
  const rangeEl = document.createElement('span');
  rangeEl.className = 'editor__range';
  const unsavedEl = document.createElement('span');
  unsavedEl.className = 'editor__unsaved';
  unsavedEl.textContent = '● 未儲存';
  const closeBtn = document.createElement('button');
  closeBtn.className = 'btn editor__close';
  closeBtn.dataset.action = 'editor-close';
  closeBtn.textContent = '關閉';
  head.append(labelEl, rangeEl, unsavedEl, closeBtn);

  const titleInput = document.createElement('input');
  titleInput.className = 'editor__title';
  titleInput.placeholder = '標題 title';
  const noteEl = document.createElement('div');
  noteEl.className = 'editor__note';
  const body = document.createElement('textarea');
  body.className = 'editor__body';
  body.placeholder = '在這裡撰寫分鏡描述（Markdown）';
  body.spellcheck = false;
  const bar = document.createElement('div');
  bar.className = 'editor__bar';
  const interim = document.createElement('div');
  interim.className = 'editor__interim';
  interim.dataset.role = 'interim';
  const saveBtn = document.createElement('button');
  saveBtn.className = 'btn btn--primary';
  saveBtn.dataset.action = 'editor-save';
  saveBtn.textContent = '存檔';
  bar.append(saveBtn);
  el.append(head, titleInput, noteEl, body, interim, bar);

  let active: EditorField = body;
  titleInput.addEventListener('focus', () => (active = titleInput));
  body.addEventListener('focus', () => (active = body));

  const showDirty = () => {
    unsavedEl.hidden = !(session && isDirty(session));
  };
  function syncFromFields() {
    if (!session) return;
    session.title = titleInput.value;
    session.body = body.value;
    showDirty();
  }
  titleInput.addEventListener('input', syncFromFields);
  body.addEventListener('input', syncFromFields);

  function renderHeader() {
    if (!session) return;
    const clip = store.state.project.clips.find((c) => c.id === session!.clipId);
    if (!clip) return;
    labelEl.textContent = store.state.clipInfo[clip.id]?.label ?? clip.mdPath;
    rangeEl.textContent = `${formatTime(clip.start)} – ${formatTime(clip.end)}`;
  }

  const askOverwrite = () => window.confirm(OVERWRITE_QUESTION);
  const saveSession = () => saveEditor(store, session!, askOverwrite);
  const guard = () =>
    resolveUnsaved(session, () => askSaveDiscardCancel('這個分鏡有尚未儲存的修改，要儲存嗎？'), saveSession);

  function hide() {
    session = null;
    el.hidden = true;
  }

  async function close(): Promise<boolean> {
    if (!(await guard())) return false;
    hide();
    return true;
  }
  closeBtn.addEventListener('click', () => void close());
  saveBtn.addEventListener('click', async () => {
    if (!session) return;
    await saveSession();
    showDirty();
    renderHeader();
    titleInput.value = session.title;
  });

  async function open(clipId: string): Promise<void> {
    if (session?.clipId === clipId) {
      body.focus();
      return;
    }
    if (!(await guard())) return;
    const next = await openEditor(store, clipId);
    if (!next) {
      if (session) hide();
      return;
    }
    session = next;
    titleInput.value = next.title;
    body.value = next.body;
    noteEl.textContent = next.frontmatterError ? FRONTMATTER_ERROR_NOTE : '';
    el.hidden = false;
    renderHeader();
    showDirty();
    body.focus();
  }

  const unsubscribe = store.subscribe(() => {
    if (!session) return;
    if (!store.state.project.clips.some((c) => c.id === session!.clipId)) {
      hide();
      return;
    }
    renderHeader();
  });

  return {
    el,
    bar,
    open,
    close,
    async saveIfDirty() {
      if (!session || !isDirty(session)) return null;
      const r = await saveSession();
      showDirty();
      renderHeader();
      return r;
    },
    isDirty: () => !!session && isDirty(session),
    currentClipId: () => session?.clipId ?? null,
    async guardRemoval(clipIds) {
      if (!session || !clipIds.includes(session.clipId)) return true;
      return guard();
    },
    activeField: () => active,
    syncFromFields,
    destroy: () => unsubscribe(),
  };
}
