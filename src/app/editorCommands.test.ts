import { describe, it, expect } from 'vitest';
import { MemoryStorage } from '../storage/memoryStorage';
import { createProject } from './projectCommands';
import { importMdFiles } from './storyboardCommands';
import { openEditor, saveEditor, resolveUnsaved, isDirty, type EditorSession } from './editorCommands';
import { parseMd } from '../md/frontmatter';

async function setup(mdText: string) {
  const s = new MemoryStorage();
  const r = await createProject(s, 't');
  if (!r.ok) throw new Error(r.error);
  await importMdFiles(r.store, [new File([mdText], 'S03.md')], { trackId: r.store.state.project.tracks[0].id, start: 62 });
  const clip = r.store.state.project.clips[0];
  return { s, store: r.store, clip };
}

const FM = '---\nid: S03\ntitle: 舊標題\nmood: dark\n---\n舊本文\n';

describe('openEditor', () => {
  // spectra-scenario: storyboard-editor / Open a clip
  it('reads title and body from the file on disk each time it opens', async () => {
    const { s, store, clip } = await setup(FM);
    const a = await openEditor(store, clip.id);
    expect(a).toMatchObject({ title: '舊標題', body: '舊本文\n', path: 'storyboards/S03.md' });
    await s.writeText(clip.mdPath, '---\ntitle: 外部\n---\n新');
    const b = await openEditor(store, clip.id);
    expect(b).toMatchObject({ title: '外部', body: '新' });
  });

  it('returns null and reports a missing file', async () => {
    const { s, store, clip } = await setup(FM);
    (s as unknown as { files: Map<string, unknown> }).files.delete(clip.mdPath);
    expect(await openEditor(store, clip.id)).toBeNull();
    expect(store.state.message).toBe('檔案遺失：storyboards/S03.md');
  });

  it('shows the whole text after an invalid frontmatter block and flags the error', async () => {
    const { store, clip } = await setup('---\nid: [oops\n---\n正文');
    const e = (await openEditor(store, clip.id))!;
    expect(e.frontmatterError).toBe(true);
    expect(e.body).toBe('正文');
  });
});

describe('saveEditor', () => {
  // spectra-scenario: storyboard-editor / Save preserves other frontmatter
  it('writes title and body, preserves other keys in order, clears dirty and updates the label', async () => {
    const { s, store, clip } = await setup(FM);
    const e = (await openEditor(store, clip.id))!;
    e.title = '新標題';
    e.body = '新本文\n';
    expect(isDirty(e)).toBe(true);
    expect(await saveEditor(store, e, () => true)).toBe('saved');
    const text = await s.readText(clip.mdPath);
    expect(text).toBe('---\nid: S03\ntitle: 新標題\nmood: dark\n---\n新本文\n');
    expect(Object.keys(parseMd(text).data!)).toEqual(['id', 'title', 'mood']);
    expect(isDirty(e)).toBe(false);
    expect(store.state.clipInfo[clip.id].label).toBe('S03 新標題');
  });

  // spectra-scenario: storyboard-editor / File changed by an AI agent while editing
  it('asks before overwriting an externally modified file; cancel leaves the file untouched', async () => {
    const { s, store, clip } = await setup(FM);
    const e = (await openEditor(store, clip.id))!;
    await s.writeText(clip.mdPath, 'Claude Code 改寫的內容');
    e.body = '我的編輯';
    let asked = 0;
    expect(await saveEditor(store, e, () => (asked++, false))).toBe('cancelled');
    expect(asked).toBe(1);
    expect(await s.readText(clip.mdPath)).toBe('Claude Code 改寫的內容');
    expect(await saveEditor(store, e, () => true)).toBe('saved');
    expect(parseMd(await s.readText(clip.mdPath)).body).toBe('我的編輯');
  });

  it('does not ask when the file was not modified externally', async () => {
    const { store, clip } = await setup(FM);
    const e = (await openEditor(store, clip.id))!;
    e.title = 'x';
    let asked = 0;
    await saveEditor(store, e, () => (asked++, true));
    expect(asked).toBe(0);
  });

  // spectra-scenario: storyboard-template / Frontmatter parsing
  it('keeps an invalid frontmatter block verbatim when saving', async () => {
    const { s, store, clip } = await setup('---\nid: [oops\n---\n正文');
    const e = (await openEditor(store, clip.id))!;
    e.body = '改過';
    await saveEditor(store, e, () => true);
    expect(await s.readText(clip.mdPath)).toBe('---\nid: [oops\n---\n改過');
  });

  it('reports write failures and stays dirty', async () => {
    const { s, store, clip } = await setup(FM);
    const e = (await openEditor(store, clip.id))!;
    e.body = 'x';
    s.writeText = async () => {
      throw new Error('disk full');
    };
    expect(await saveEditor(store, e, () => true)).toBe('failed');
    expect(store.state.message).toBe('儲存失敗：disk full');
    expect(isDirty(e)).toBe(true);
  });
});

describe('resolveUnsaved', () => {
  const dirty = (): EditorSession => ({
    clipId: 'c', path: 'p', original: '', lastModified: 0,
    baseTitle: '', baseBody: 'a', title: '', body: 'b', frontmatterError: false,
  });
  const never = async () => {
    throw new Error('should not ask');
  };

  it('proceeds without asking when nothing is edited', async () => {
    expect(await resolveUnsaved(null, never, async () => 'saved')).toBe(true);
    expect(await resolveUnsaved({ ...dirty(), body: 'a' }, never, async () => 'saved')).toBe(true);
  });

  // spectra-scenario: storyboard-editor / Switch with unsaved edits and cancel
  it('cancel blocks the switch and keeps the edits', async () => {
    const s = dirty();
    expect(await resolveUnsaved(s, async () => 'cancel', async () => 'saved')).toBe(false);
    expect(s.body).toBe('b');
  });

  it('discard continues; save continues only when the save succeeds', async () => {
    expect(await resolveUnsaved(dirty(), async () => 'discard', async () => 'saved')).toBe(true);
    expect(await resolveUnsaved(dirty(), async () => 'save', async () => 'saved')).toBe(true);
    expect(await resolveUnsaved(dirty(), async () => 'save', async () => 'cancelled')).toBe(false);
    expect(await resolveUnsaved(dirty(), async () => 'save', async () => 'failed')).toBe(false);
  });
});
