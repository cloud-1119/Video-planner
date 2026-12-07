import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { MemoryStorage } from '../storage/memoryStorage';
import { createProject } from '../app/projectCommands';
import { addTrack, createFromTemplate } from '../app/storyboardCommands';
import { loadAudio } from '../app/audioCommands';
import { mountApp, type AppView } from './app';
import { decodeWithWebAudio as decode } from '../audio/decode';

vi.mock('../audio/decode', () => ({
  // each file gets its own loudness, so the waveform tells which audio is shown
  decodeWithWebAudio: async (file: File) => ({
    duration: 60, channels: [new Float32Array(8).fill(file.name === 'a.mp3' ? 0.25 : 0.75)],
  }),
}));

const loaded: string[] = [];
let view: AppView | null = null;

beforeEach(() => {
  loaded.length = 0;
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  URL.createObjectURL = (f) => {
    loaded.push((f as File).name);
    return 'blob:x';
  };
  URL.revokeObjectURL = () => {};
});
afterEach(() => {
  view?.destroy();
  view = null;
  document.body.innerHTML = '';
});

async function mount() {
  const r = await createProject(new MemoryStorage(), 't');
  if (!r.ok) throw new Error(r.error);
  const root = document.createElement('div');
  document.body.append(root);
  view = mountApp(root, r.store, { onNewProject() {}, onOpenProject() {}, saveDraft: async () => true });
  return r.store;
}
const press = (key: string, target: EventTarget = document.body, init: KeyboardEventInit = {}) => {
  const e = new KeyboardEvent('keydown', { key, ctrlKey: true, bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(e);
  return e;
};
const settle = () => new Promise((r) => setTimeout(r, 20));

describe('Ctrl+Z / Ctrl+Y', () => {
  it('undoes and redoes from outside a text field', async () => {
    const store = await mount();
    addTrack(store);
    press('z');
    await settle();
    expect(store.state.project.tracks).toHaveLength(1);
    press('y');
    await settle();
    expect(store.state.project.tracks).toHaveLength(2);
  });

  // spectra-scenario: edit-history / Typing in the editor
  it('leaves the keys to a focused text field', async () => {
    const store = await mount();
    addTrack(store);
    const field = document.createElement('textarea');
    document.body.append(field);
    expect(press('z', field).defaultPrevented).toBe(false);
    await settle();
    expect(store.state.project.tracks).toHaveLength(2);
  });

  it('does nothing while a dialog is open', async () => {
    const store = await mount();
    addTrack(store);
    const modal = document.createElement('div');
    modal.className = 'modal';
    document.body.append(modal);
    press('z', modal);
    await settle();
    expect(store.state.project.tracks).toHaveLength(2);
  });

  // spectra-scenario: edit-history / Cancel keeps the clip
  it('asks before removing the clip with unsaved editor text, and cancel keeps it', async () => {
    const store = await mount();
    await createFromTemplate(store);
    const id = store.state.project.clips[0].id;
    view!.el.querySelector<HTMLElement>('[data-tab="flowchart"]')!.click();
    view!.el.querySelector(`.flowchart__canvas [data-clip-id="${id}"]`)!.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    await settle();
    const body = view!.el.querySelector<HTMLTextAreaElement>('.editor__body')!;
    body.value = 'changed';
    body.dispatchEvent(new Event('input'));
    press('z');
    await settle();
    document.querySelector<HTMLElement>('[data-choice="cancel"]')!.click();
    await settle();
    expect(store.state.project.clips).toHaveLength(1);
    expect(body.value).toBe('changed');
  });

  // spectra-scenario: edit-history / Undo restores previous audio
  it('reloads the previous audio, and clears it when there was none', async () => {
    const store = await mount();
    await loadAudio(store, new File(['a'], 'a.mp3'), decode);
    await loadAudio(store, new File(['b'], 'b.mp3'), decode);
    loaded.length = 0;
    press('z');
    await settle();
    expect(store.state.project.audio!.path).toBe('audio/a.mp3');
    expect(loaded).toEqual(['a.mp3']);
    expect(Math.max(...store.peaks!.map((k) => k.max))).toBe(0.25);
    press('z');
    await settle();
    expect(store.state.project.audio).toBeNull();
    expect(store.peaks).toBeNull();
  });
});

describe('undo to an audio file that can no longer be read', () => {
  it('shows no waveform instead of the other audio', async () => {
    const store = await mount();
    await loadAudio(store, new File(['a'], 'a.mp3'), decode);
    await loadAudio(store, new File(['b'], 'b.mp3'), decode);
    vi.spyOn(store.storage, 'getFile').mockRejectedValue(new Error('gone'));
    press('z');
    await settle();
    expect(store.state.project.audio!.path).toBe('audio/a.mp3');
    expect(store.peaks).toBeNull();
    expect(store.state.message).toBe('無法載入音訊檔：audio/a.mp3');
  });
});

describe('Ctrl+K', () => {
  async function withClip() {
    const store = await mount();
    await createFromTemplate(store, { trackId: store.state.project.tracks[0].id, start: 10 });
    store.patch({ playhead: 12 });
    return store;
  }

  it('splits on the timeline tab', async () => {
    const store = await withClip();
    expect(press('k').defaultPrevented).toBe(true);
    await settle();
    expect(store.state.project.clips).toHaveLength(2);
  });

  it('is swallowed without splitting in a text field or on the flowchart tab', async () => {
    const store = await withClip();
    const field = document.createElement('textarea');
    document.body.append(field);
    expect(press('k', field).defaultPrevented).toBe(true);
    view!.el.querySelector<HTMLElement>('[data-tab="flowchart"]')!.click();
    expect(press('k').defaultPrevented).toBe(true);
    await settle();
    expect(store.state.project.clips).toHaveLength(1);
  });
});
