import type { AppStore } from '../app/store';
import { buildFlowchart } from '../flowchart/model';
import { renderFlowchartSvg } from '../flowchart/svg';

export interface FlowchartView {
  el: HTMLElement;
  show(): void;
  hide(): void;
  destroy(): void;
}

export function createFlowchartView(
  store: AppStore, hooks: { openClip(id: string): void; exportFlowchart(): void },
): FlowchartView {
  const el = document.createElement('div');
  el.className = 'flowchart';
  el.hidden = true;
  const bar = document.createElement('div');
  bar.className = 'flowchart__bar';
  const exportBtn = document.createElement('button');
  exportBtn.className = 'btn btn--primary';
  exportBtn.dataset.action = 'export-flowchart';
  exportBtn.textContent = '匯出流程圖';
  exportBtn.addEventListener('click', () => hooks.exportFlowchart());
  bar.append(exportBtn);
  const canvas = document.createElement('div');
  canvas.className = 'flowchart__canvas';
  el.append(bar, canvas);

  // The playhead is left out so that playback does not redraw the diagram every frame.
  const renderKey = () =>
    JSON.stringify([store.state.project.tracks, store.state.project.clips, store.state.clipInfo, store.state.selectedClipIds]);
  let lastKey = '';
  function render() {
    lastKey = renderKey();
    // renderFlowchartSvg escapes every piece of project text.
    canvas.innerHTML = renderFlowchartSvg(buildFlowchart(store.state.project, store.state.clipInfo)).svg;
    // Selection is marked on screen only; the exported image has none.
    for (const node of canvas.querySelectorAll('[data-clip-id]')) {
      if (store.state.selectedClipIds.includes(node.getAttribute('data-clip-id')!)) node.setAttribute('data-selected', '');
    }
  }
  const unsubscribe = store.subscribe(() => {
    if (!el.hidden && renderKey() !== lastKey) render();
  });
  const clipIdAt = (e: Event) => (e.target as Element).closest('[data-clip-id]')?.getAttribute('data-clip-id');
  // Delete acts on the selected clip, so the node being looked at has to be the selected one.
  canvas.addEventListener('click', (e) => {
    const id = clipIdAt(e);
    if (id && !(store.state.selectedClipIds.length === 1 && store.state.selectedClipIds[0] === id)) store.patch({ selectedClipIds: [id] });
  });
  canvas.addEventListener('dblclick', (e) => {
    const id = clipIdAt(e);
    if (!id) return;
    store.patch({ selectedClipIds: [id] });
    hooks.openClip(id);
  });

  return {
    el,
    show() {
      el.hidden = false;
      render();
    },
    hide() {
      el.hidden = true;
    },
    destroy: () => unsubscribe(),
  };
}
