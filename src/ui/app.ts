import { addTrack, createFromTemplate, deleteClips, deleteTrack, importMdFiles, renameTrack } from '../app/storyboardCommands';
import { refreshClipInfo } from '../app/projectCommands';
import { installLeaveGuard } from '../app/leaveGuard';
import { runExport, saveAndExport } from '../app/scriptCommands';
import { attachClipHover } from './clipHover';
import { attachClipInteractions } from './clipInteractions';
import type { AppStore } from '../app/store';
import { splitAtPlayhead } from '../app/clipOps';
import { loadAudio, loadExistingAudio, setDecodedAudio } from '../app/audioCommands';
import { decodeWithWebAudio } from '../audio/decode';
import { paintWaveform } from '../audio/peaks';
import { createPlayer } from '../audio/player';
import { drawnLength } from '../timeline/ops';
import { createEditorPanel } from './editorPanel';
import { isTextField, onAltRelease } from './keys';
import { createVoiceInput } from './voiceInput';
import { runFlowchartExport } from '../app/flowchartCommands';
import { rasterizeSvg } from './rasterize';
import { createFlowchartView } from './flowchartView';
import { openSettingsDialog } from './settingsDialog';
import { applySettings } from '../app/settingsCommands';
import { formatTime } from './timeFormat';
import { createTimeline, type Timeline } from './timeline';

export interface AppView {
  el: HTMLElement;
  store: AppStore;
  /** True when the project is unsaved or the editor holds unsaved edits. */
  isDirty(): boolean;
  timeline: Timeline;
  destroy(): void;
}

function button(label: string, action: string, onClick: () => void, cls = ''): HTMLButtonElement {
  const b = document.createElement('button');
  b.className = `btn ${cls}`.trim();
  b.dataset.action = action;
  b.textContent = label;
  b.addEventListener('click', onClick);
  return b;
}

export interface AppActions {
  onNewProject(): void;
  onOpenProject(): void;
  /** Present when a recent project can be reopened. */
  onReopen?: () => void;
  /** Asks the user for a folder and moves a draft into it. Resolves true when saved. */
  saveDraft(): Promise<boolean>;
}

export function mountApp(root: HTMLElement, store: AppStore, actions: AppActions): AppView {
  root.innerHTML = '';
  const el = document.createElement('div');
  el.className = 'shell';

  // --- toolbar ---
  const toolbar = document.createElement('header');
  toolbar.className = 'toolbar';
  const titleWrap = document.createElement('div');
  titleWrap.className = 'toolbar__title';
  const titleText = document.createElement('span');
  titleText.className = 'toolbar__name';
  const unsaved = document.createElement('span');
  unsaved.className = 'toolbar__unsaved';
  unsaved.textContent = '● 未儲存';
  const draftTag = document.createElement('span');
  draftTag.className = 'toolbar__unsaved toolbar__draft';
  draftTag.textContent = '草稿（尚未存到資料夾）';
  titleWrap.append(titleText, unsaved, draftTag);

  const mdInput = document.createElement('input');
  mdInput.type = 'file';
  mdInput.accept = '.md';
  mdInput.multiple = true;
  mdInput.hidden = true;
  mdInput.addEventListener('change', async () => {
    const files = [...(mdInput.files ?? [])];
    mdInput.value = '';
    await importMdFiles(store, files);
  });

  const audioInput = document.createElement('input');
  audioInput.type = 'file';
  audioInput.accept = 'audio/*,.mp3,.wav,.m4a,.aac,.ogg,.flac';
  audioInput.hidden = true;
  audioInput.addEventListener('change', () => {
    const f = audioInput.files?.[0];
    audioInput.value = '';
    if (f) void setAudio(f);
  });

  const player = createPlayer(store);
  const editorEl = document.createElement('aside');
  editorEl.className = 'editor-panel';
  const editor = createEditorPanel(store, editorEl);
  const voice = createVoiceInput({
    win: window,
    getField: () => editor.activeField(),
    onInserted: () => editor.syncFromFields(),
    onError: (m) => store.notify(m),
    interimEl: editorEl.querySelector<HTMLElement>('[data-role="interim"]')!,
  });
  editor.bar.prepend(voice.button, voice.select);
  function openClip(clipId: string) {
    const info = store.state.clipInfo[clipId];
    const clip = store.state.project.clips.find((c) => c.id === clipId);
    if (info?.missing && clip) {
      store.notify(`檔案遺失：${clip.mdPath}`);
      return;
    }
    void editor.open(clipId);
  }
  async function setAudio(file: File) {
    if (await loadAudio(store, file, decodeWithWebAudio)) {
      const saved = store.state.project.audio;
      player.load(saved ? await store.storage.getFile(saved.path) : null);
    }
  }

  const actionBar = document.createElement('div');
  actionBar.className = 'toolbar__actions';
  const saveEverything = async () => {
    if (store.draft && !(await actions.saveDraft())) return;
    await saveAndExport(store, editor);
  };
  const editSettings = async () => {
    const next = await openSettingsDialog(document, { settings: store.state.project.settings, playhead: store.state.playhead });
    if (next) applySettings(store, next);
  };
  actionBar.append(
    button('新建專案', 'new-project', () => actions.onNewProject()),
    button('開啟專案', 'open-project', () => actions.onOpenProject()),
    ...(actions.onReopen ? [button('重新開啟最近專案', 'reopen', () => actions.onReopen!())] : []),
    button('存檔', 'save', () => void saveEverything(), 'btn--primary'),
    button('專案設定', 'settings', () => void editSettings()),
    button('匯出 AI 腳本', 'export-script', () => void runExport(store, editor, () => actions.saveDraft())),
    button('開啟音訊', 'open-audio', () => audioInput.click()),
    button('開啟分鏡檔', 'open-md', () => mdInput.click()),
    button('新建分鏡', 'new-storyboard', () => void createFromTemplate(store)),
    button('新增軌道', 'add-track', () => addTrack(store)),
    mdInput,
    audioInput,
  );
  toolbar.append(titleWrap, actionBar);

  // --- body ---
  const body = document.createElement('div');
  body.className = 'shell__body';
  const left = document.createElement('div');
  left.className = 'shell__left';

  const timeline = createTimeline(store, {
    seek: (t) => player.seek(t),
    paintAudio: (ctx, w, h, scrollLeft, pps) => {
      const dur = store.state.project.audio?.duration;
      if (store.peaks && dur) paintWaveform(ctx, w, h, scrollLeft, pps, store.peaks, dur, '#8B5CF6');
    },
    afterRender: (api) => {
      attachClipInteractions(api, store, { openClip, editor });
      const lane = api.content.querySelector<HTMLElement>('[data-role="audio-lane"]');
      if (!lane) return;
      lane.addEventListener('dragover', (e) => {
        e.preventDefault();
        lane.classList.add('lane--drop');
      });
      lane.addEventListener('dragleave', () => lane.classList.remove('lane--drop'));
      lane.addEventListener('drop', (e) => {
        e.preventDefault();
        lane.classList.remove('lane--drop');
        const f = e.dataTransfer?.files?.[0];
        if (f) void setAudio(f);
      });
    },
    confirmDeleteTrack: () => window.confirm('此軌道上的分鏡方塊會一併移除（.md 檔案會保留）。確定刪除？'),
    promptTrackName: (current) => window.prompt('軌道名稱', current),
    addTrack: () => addTrack(store),
    deleteTrack: async (id) => {
      const ids = store.state.project.clips.filter((c) => c.trackId === id).map((c) => c.id);
      if (!(await editor.guardRemoval(ids))) return;
      deleteTrack(store, id, () => window.confirm('此軌道上的分鏡方塊會一併移除（.md 檔案會保留）。確定刪除？'));
    },
    renameTrack: (id, name) => renameTrack(store, id, name),
  });
  const clipHover = attachClipHover(timeline, store);

  const transport = document.createElement('footer');
  transport.className = 'transport';
  const playBtn = document.createElement('button');
  playBtn.className = 'btn transport__play';
  playBtn.dataset.action = 'play';
  playBtn.addEventListener('click', () => player.toggle());
  const timeEl = document.createElement('div');
  timeEl.className = 'transport__time';
  const zoomEl = document.createElement('div');
  zoomEl.className = 'transport__zoom';
  transport.append(playBtn, timeEl, zoomEl);
  const flowchart = createFlowchartView(store, {
    openClip,
    exportFlowchart: () => void runFlowchartExport(store, editor, () => actions.saveDraft(), rasterizeSvg),
  });

  const tabs = document.createElement('nav');
  tabs.className = 'tabs';
  tabs.setAttribute('role', 'tablist');
  let timelineScroll = { left: 0, top: 0 };
  function showTab(tab: 'timeline' | 'flowchart') {
    const chart = tab === 'flowchart';
    if (chart === timeline.el.hidden) return;
    // A hidden viewport can lose its scroll position, so remember it.
    if (chart) timelineScroll = { left: timeline.viewport.scrollLeft, top: timeline.viewport.scrollTop };
    timeline.el.hidden = chart;
    transport.hidden = chart;
    if (chart) {
      clipHover.hide();
      flowchart.show();
    } else {
      flowchart.hide();
      timeline.render();
      timeline.viewport.scrollLeft = timelineScroll.left;
      timeline.viewport.scrollTop = timelineScroll.top;
    }
    for (const b of tabs.children) b.setAttribute('aria-selected', String((b as HTMLElement).dataset.tab === tab));
  }
  for (const [tab, label] of [['timeline', '時間軸'], ['flowchart', '流程圖']] as const) {
    const b = document.createElement('button');
    b.className = 'tabs__tab';
    b.dataset.tab = tab;
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-selected', String(tab === 'timeline'));
    b.textContent = label;
    b.addEventListener('click', () => showTab(tab));
    tabs.append(b);
  }
  left.append(tabs, timeline.el, transport, flowchart.el);

  body.append(left, editorEl);

  // --- message toast ---
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.hidden = true;
  toast.addEventListener('click', () => store.notify(null));

  el.append(toolbar, body, toast);
  root.append(el);

  function refresh() {
    const s = store.state;
    titleText.textContent = s.project.title;
    unsaved.hidden = !s.unsaved || store.draft;
    draftTag.hidden = !store.draft;
    document.title = `${s.unsaved ? '● ' : ''}${s.project.title} — MV Planner`;
    const total = s.project.audio?.duration ?? drawnLength(null, s.project.clips);
    playBtn.textContent = player.playing ? '❚❚ 暫停' : '▶ 播放';
    playBtn.disabled = !s.project.audio;
    timeEl.innerHTML = '';
    timeEl.append(formatTime(s.playhead) + ' ');
    const totalEl = document.createElement('span');
    totalEl.textContent = '/ ' + formatTime(total);
    timeEl.append(totalEl);
    zoomEl.textContent = `ZOOM ${Math.round(s.pixelsPerSecond)} px/s`;
    toast.hidden = !s.message;
    toast.textContent = s.message ?? '';
  }
  const unsubscribe = store.subscribe(refresh);
  refresh();
  timeline.render();

  const onKey = (e: KeyboardEvent) => {
    if (e.code === 'Space' && !isTextField(e.target)) {
      e.preventDefault();
      player.toggle();
    }
  };
  const onDelete = async (e: KeyboardEvent) => {
    const ids = [...store.state.selectedClipIds];
    if ((e.key === 'Delete' || e.key === 'Backspace') && !isTextField(e.target) && ids.length) {
      e.preventDefault();
      if (await editor.guardRemoval(ids)) deleteClips(store, ids);
    }
  };
  let stepping = false;
  async function stepHistory(direction: 'undo' | 'redo') {
    const next = store.peek(direction);
    if (!next || stepping) return;
    stepping = true;
    try {
      const removed = store.state.project.clips.filter((c) => !next.clips.some((n) => n.id === c.id));
      if (!(await editor.guardRemoval(removed.map((c) => c.id)))) return;
      const audioPath = store.state.project.audio?.path ?? null;
      store[direction]();
      if ((store.state.project.audio?.path ?? null) !== audioPath) {
        // dropped first, so a file that cannot be read leaves no waveform of the other audio
        setDecodedAudio(store, null);
        player.load(await loadExistingAudio(store, decodeWithWebAudio));
      }
      await refreshClipInfo(store);
    } finally {
      stepping = false;
    }
  }
  const onHistory = (e: KeyboardEvent) => {
    const key = e.key.toLowerCase();
    if (!(e.ctrlKey || e.metaKey) || e.shiftKey || (key !== 'z' && key !== 'y')) return;
    if (isTextField(e.target) || document.querySelector('.modal')) return;
    e.preventDefault();
    void stepHistory(key === 'z' ? 'undo' : 'redo');
  };
  const onSplit = (e: KeyboardEvent) => {
    if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'k') return;
    e.preventDefault(); // otherwise the browser focuses its search bar
    if (e.repeat || timeline.el.hidden || isTextField(e.target) || document.querySelector('.modal')) return;
    void splitAtPlayhead(store, editor);
  };
  const onFocus = () => void refreshClipInfo(store);
  const onSave = (e: KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      void saveEverything();
    }
  };
  const removeLeaveGuard = installLeaveGuard(window, () => store.state.unsaved || editor.isDirty());
  document.addEventListener('keydown', onKey);
  document.addEventListener('keydown', onDelete);
  document.addEventListener('keydown', onSave);
  document.addEventListener('keydown', onHistory);
  document.addEventListener('keydown', onSplit);
  window.addEventListener('focus', onFocus);
  window.addEventListener('keyup', onAltRelease);

  void loadExistingAudio(store, decodeWithWebAudio).then((file) => player.load(file));

  return {
    el,
    store,
    isDirty: () => store.state.unsaved || editor.isDirty(),
    timeline,
    destroy: () => {
      unsubscribe();
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('keydown', onDelete);
      document.removeEventListener('keydown', onSave);
      document.removeEventListener('keydown', onHistory);
      document.removeEventListener('keydown', onSplit);
      removeLeaveGuard();
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('keyup', onAltRelease);
      player.destroy();
      editor.destroy();
      clipHover.destroy();
      timeline.destroy();
      flowchart.destroy();
    },
  };
}
