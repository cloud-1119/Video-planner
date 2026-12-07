import { describe, it, expect, beforeEach, vi } from 'vitest';
import { MemoryStorage } from '../storage/memoryStorage';
import { createProject } from '../app/projectCommands';
import { createFromTemplate } from '../app/storyboardCommands';
import { createFlowchartView } from './flowchartView';
import { mountApp } from './app';

beforeEach(() => {
  document.body.innerHTML = '';
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
});

async function setup(clips = 1) {
  const r = await createProject(new MemoryStorage(), 't');
  if (!r.ok) throw new Error(r.error);
  for (let i = 0; i < clips; i++) {
    r.store.patch({ playhead: i * 10 });
    await createFromTemplate(r.store);
  }
  return r.store;
}
const nodes = (el: Element) => el.querySelectorAll('[data-clip-id]');

describe('flowchart view', () => {
  it('redraws on timeline changes while visible, but not for the playhead', async () => {
    const store = await setup();
    const view = createFlowchartView(store, { openClip: () => {}, exportFlowchart: () => {} });
    view.show();
    expect(nodes(view.el)).toHaveLength(1);
    const svg = view.el.querySelector('svg');
    store.patch({ playhead: 3 });
    expect(view.el.querySelector('svg')).toBe(svg);
    store.patch({ playhead: 30 });
    await createFromTemplate(store);
    expect(nodes(view.el)).toHaveLength(2);
    view.destroy();
  });

  // spectra-scenario: storyboard-flowchart / Double-click a node
  it('opens the double-clicked clip and offers export', async () => {
    const store = await setup(2);
    const openClip = vi.fn();
    const exportFlowchart = vi.fn();
    const view = createFlowchartView(store, { openClip, exportFlowchart });
    view.show();
    nodes(view.el)[1].querySelector('text')!.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    expect(openClip).toHaveBeenCalledWith(store.state.project.clips[1].id);
    view.el.querySelector<HTMLButtonElement>('[data-action="export-flowchart"]')!.click();
    expect(exportFlowchart).toHaveBeenCalled();
    view.destroy();
  });

  // spectra-scenario: storyboard-flowchart / Switch to the flowchart
  it('replaces the timeline and keeps the editor', async () => {
    const store = await setup();
    const root = document.createElement('div');
    document.body.append(root);
    const app = mountApp(root, store, { onNewProject: () => {}, onOpenProject: () => {}, saveDraft: async () => false });
    const q = <E extends HTMLElement>(sel: string) => root.querySelector<E>(sel)!;
    expect(q('.flowchart').hidden).toBe(true);
    root.querySelector('.clip')!.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    await vi.waitFor(() => expect(q('.editor-panel').hidden).toBe(false));
    q('[data-tab="flowchart"]').click();
    expect(q('.flowchart').hidden).toBe(false);
    expect(q('.tl').hidden).toBe(true);
    expect(q('.transport').hidden).toBe(true);
    expect(q('.editor-panel').hidden).toBe(false);
    q('[data-tab="timeline"]').click();
    expect(q('.tl').hidden).toBe(false);
    expect(q('.flowchart').hidden).toBe(true);
    app.destroy();
  });

  async function mounted() {
    const store = await setup(2);
    const root = document.createElement('div');
    document.body.append(root);
    const app = mountApp(root, store, { onNewProject: () => {}, onOpenProject: () => {}, saveDraft: async () => false });
    root.querySelector<HTMLElement>('[data-tab="flowchart"]')!.click();
    return { store, root, app };
  }

  // spectra-scenario: storyboard-flowchart / External edit appears after focus
  it('shows an external edit once the window regains focus', async () => {
    const { store, root, app } = await mounted();
    await store.storage.writeText('storyboards/S01.md', '### 特效\n粒子爆散\n');
    window.dispatchEvent(new Event('focus'));
    await vi.waitFor(() => expect(root.querySelector('.flowchart svg')!.textContent).toContain('特效：粒子爆散'));
    app.destroy();
  });

  // spectra-scenario: storyboard-flowchart / Double-click a node
  it('shows the double-clicked storyboard in the editor', async () => {
    const { store, root, app } = await mounted();
    await store.storage.writeText('storyboards/S02.md', '---\ntitle: 主歌\n---\n副歌前的內文');
    nodes(root.querySelector('.flowchart')!)[1].dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    await vi.waitFor(() => expect(root.querySelector<HTMLTextAreaElement>('.editor-panel textarea')!.value).toBe('副歌前的內文'));
    expect(root.querySelector<HTMLInputElement>('.editor-panel input')!.value).toBe('主歌');
    app.destroy();
  });


  it('selects the clicked node so Delete removes what is visible', async () => {
    const { store, root, app } = await mounted();
    const second = store.state.project.clips[1].id;
    store.patch({ selectedClipIds: [store.state.project.clips[0].id] });
    nodes(root.querySelector('.flowchart')!)[1].dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(store.state.selectedClipIds).toEqual([second]);
    expect(root.querySelector('.flowchart [data-selected]')!.getAttribute('data-clip-id')).toBe(second);
    app.destroy();
  });

  it('keeps the timeline scroll when the current tab is clicked again', async () => {
    const { root, app } = await mounted();
    root.querySelector<HTMLElement>('[data-tab="timeline"]')!.click();
    app.timeline.viewport.scrollLeft = 480;
    root.querySelector<HTMLElement>('[data-tab="timeline"]')!.click();
    expect(app.timeline.viewport.scrollLeft).toBe(480);
    app.destroy();
  });
});
