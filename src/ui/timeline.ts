import { drawnLength, outOfRange } from '../timeline/ops';
import type { AppStore } from '../app/store';
import { renderClipEl } from './clipsLane';
import { formatTime } from './timeFormat';
import { zoomAt } from './zoom';
import { markAltUsed } from './keys';

export const HEAD_W = 128;
export const RULER_H = 34;
export const AUDIO_H = 84;
export const TRACK_H = 64;

export interface TimelineHooks {
  /** Moves the playhead (and the audio position). */
  seek(time: number): void;
  confirmDeleteTrack(): boolean;
  promptTrackName(current: string): string | null;
  addTrack(): void;
  deleteTrack(trackId: string): void | Promise<void>;
  renameTrack(trackId: string, name: string): void;
  /** Paints the audio lane (waveform). `scrollLeft` is the lane x offset of the canvas. */
  paintAudio?(ctx: CanvasRenderingContext2D, w: number, h: number, scrollLeft: number, pps: number): void;
  /** Called after each full render so interactions can attach to freshly built elements. */
  afterRender?(api: Timeline): void;
}

export interface Timeline {
  el: HTMLElement;
  viewport: HTMLElement;
  content: HTMLElement;
  render(): void;
  paint(): void;
  /** Time at a client x coordinate. */
  timeAtClientX(clientX: number): number;
  laneEl(trackId: string): HTMLElement | null;
  destroy(): void;
}

const COLORS = {
  obsidian: '#0E1118', obsidian2: '#151A24', mint: '#10B981', neon: '#8B5CF6', text: '#F3F4F6', border: '#374151',
};

export function createTimeline(store: AppStore, hooks: TimelineHooks): Timeline {
  const el = document.createElement('div');
  el.className = 'tl';
  const viewport = document.createElement('div');
  viewport.className = 'tl-viewport';
  const content = document.createElement('div');
  content.className = 'tl-content';
  viewport.append(content);
  el.append(viewport);

  let rulerCanvas: HTMLCanvasElement | null = null;
  let audioCanvas: HTMLCanvasElement | null = null;
  let playheadEl: HTMLElement | null = null;
  let lastKey = '';

  const pps = () => store.state.pixelsPerSecond;
  const audioDuration = () => store.state.project.audio?.duration ?? null;
  const length = () => drawnLength(audioDuration(), store.state.project.clips);
  const laneW = () => length() * pps();
  const visibleLaneW = () => Math.max(100, viewport.clientWidth - HEAD_W);

  function timeAtClientX(clientX: number): number {
    const rect = viewport.getBoundingClientRect();
    const x = clientX - rect.left - HEAD_W + viewport.scrollLeft;
    return Math.max(0, x / pps());
  }

  function mkHead(cls: string, vertical: string, name: string): HTMLElement {
    const head = document.createElement('div');
    head.className = `row__head ${cls}`;
    const v = document.createElement('span');
    v.className = 'row__vertical';
    v.textContent = vertical;
    const n = document.createElement('span');
    n.className = 'row__name';
    n.textContent = name;
    head.append(v, n);
    return head;
  }

  function mkRow(cls: string, height: number): { row: HTMLElement; lane: HTMLElement } {
    const row = document.createElement('div');
    row.className = `row ${cls}`;
    row.style.height = `${height}px`;
    row.style.width = `${HEAD_W + laneW()}px`;
    const lane = document.createElement('div');
    lane.className = 'row__lane';
    lane.style.width = `${laneW()}px`;
    return { row, lane };
  }

  function paintRuler() {
    if (!rulerCanvas) return;
    const ctx = rulerCanvas.getContext('2d');
    if (!ctx) return;
    const w = rulerCanvas.width;
    const h = rulerCanvas.height;
    const sl = viewport.scrollLeft;
    const p = pps();
    ctx.clearRect(0, 0, w, h);
    const t0 = Math.floor(sl / p) - 1;
    const t1 = Math.min(Math.ceil((sl + w) / p) + 1, Math.ceil(length()));
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.textBaseline = 'top';
    if (p >= 100) {
      ctx.strokeStyle = COLORS.border;
      ctx.beginPath();
      for (let t = Math.max(0, t0); t <= t1; t += 0.1) {
        const x = Math.round(t * p - sl) + 0.5;
        ctx.moveTo(x, h - 5);
        ctx.lineTo(x, h);
      }
      ctx.stroke();
    }
    for (let t = Math.max(0, t0); t <= t1; t++) {
      const x = Math.round(t * p - sl) + 0.5;
      const major = t % 15 === 0;
      const mid = t % 5 === 0;
      ctx.strokeStyle = major ? COLORS.text : mid ? '#9CA3AF' : COLORS.border;
      ctx.lineWidth = major ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.lineTo(x, major ? 8 : mid ? h - 14 : h - 8);
      ctx.stroke();
      if (major || (p >= 80 && mid)) {
        ctx.fillStyle = major ? COLORS.text : '#9CA3AF';
        ctx.fillText(formatTime(t).slice(0, 5), x + 4, 4);
      }
    }
    ctx.lineWidth = 1;
  }

  function paintAudio() {
    if (!audioCanvas) return;
    const ctx = audioCanvas.getContext('2d');
    if (!ctx) return;
    const w = audioCanvas.width;
    const h = audioCanvas.height;
    ctx.clearRect(0, 0, w, h);
    if (hooks.paintAudio) hooks.paintAudio(ctx, w, h, viewport.scrollLeft, pps());
    // out-of-range zone (beyond audio end)
    const oor = outOfRange(audioDuration(), store.state.project.clips);
    if (oor) {
      const x0 = oor.from * pps() - viewport.scrollLeft;
      const x1 = oor.to * pps() - viewport.scrollLeft;
      ctx.fillStyle = 'rgba(55,65,81,0.55)';
      ctx.fillRect(Math.max(0, x0), 0, Math.max(0, x1 - Math.max(0, x0)), h);
    }
  }

  function paint() {
    paintRuler();
    paintAudio();
  }

  function sizeCanvas(c: HTMLCanvasElement, h: number) {
    c.width = Math.floor(visibleLaneW());
    c.height = h;
    c.style.width = `${c.width}px`;
    c.style.height = `${h}px`;
  }

  function updatePlayhead() {
    if (!playheadEl) return;
    playheadEl.style.left = `${HEAD_W + store.state.playhead * pps()}px`;
  }

  function renderKey(): string {
    const s = store.state;
    return JSON.stringify([s.project, s.pixelsPerSecond, s.selectedClipIds, s.selectedTrackId, s.clipInfo, s.audioVersion, viewport.clientWidth]);
  }

  function render() {
    lastKey = renderKey();
    const s = store.state;
    // clearing the content can clamp the vertical position, so put it back afterwards
    const scrollTop = viewport.scrollTop;
    content.innerHTML = '';
    content.style.width = `${HEAD_W + laneW()}px`;

    // ruler row
    const r = mkRow('row--ruler', RULER_H);
    r.row.append(mkHead('row__head--ruler', 'TIME', '時間'), r.lane);
    rulerCanvas = document.createElement('canvas');
    rulerCanvas.className = 'lane-canvas';
    sizeCanvas(rulerCanvas, RULER_H);
    r.lane.append(rulerCanvas);
    const scrub = (e: PointerEvent) => hooks.seek(timeAtClientX(e.clientX));
    r.lane.addEventListener('pointerdown', (e) => {
      r.lane.setPointerCapture(e.pointerId);
      scrub(e);
      const move = (ev: PointerEvent) => scrub(ev);
      const up = () => {
        r.lane.removeEventListener('pointermove', move);
        r.lane.removeEventListener('pointerup', up);
      };
      r.lane.addEventListener('pointermove', move);
      r.lane.addEventListener('pointerup', up);
    });

    // audio row
    const a = mkRow('row--audio', AUDIO_H);
    a.row.append(mkHead('row__head--audio', 'AUDIO', s.project.audio ? s.project.audio.path.split('/').pop()! : '無音訊'), a.lane);
    a.lane.dataset.role = 'audio-lane';
    audioCanvas = document.createElement('canvas');
    audioCanvas.className = 'lane-canvas';
    sizeCanvas(audioCanvas, AUDIO_H);
    a.lane.append(audioCanvas);
    if (!s.project.audio) {
      const hint = document.createElement('div');
      hint.className = 'lane-hint';
      hint.textContent = '拖曳音訊檔到這裡，或按「開啟音訊」';
      a.lane.append(hint);
    }

    // storyboard rows
    s.project.tracks.forEach((track, i) => {
      const t = mkRow('row--track', TRACK_H);
      if (track.id === s.selectedTrackId) t.row.classList.add('row--selected');
      const head = mkHead('row__head--track', `TRACK ${String(i + 1).padStart(2, '0')}`, track.name);
      head.dataset.trackId = track.id;
      head.title = '雙擊重新命名';
      head.addEventListener('pointerdown', () => {
        if (store.state.selectedTrackId !== track.id) store.patch({ selectedTrackId: track.id });
      });
      head.addEventListener('dblclick', () => {
        const name = hooks.promptTrackName(track.name);
        if (name) hooks.renameTrack(track.id, name);
      });
      const del = document.createElement('button');
      del.className = 'row__del';
      del.textContent = '×';
      del.title = '刪除此軌道';
      del.disabled = s.project.tracks.length <= 1;
      del.addEventListener('click', (ev) => {
        ev.stopPropagation();
        hooks.deleteTrack(track.id);
      });
      head.append(del);
      t.lane.dataset.trackId = track.id;
      t.lane.classList.add('lane--track');
      s.project.clips
        .filter((c) => c.trackId === track.id)
        .sort((x, y) => x.start - y.start)
        .forEach((c) => {
          const index = s.project.clips.indexOf(c);
          t.lane.append(renderClipEl(c, s.clipInfo[c.id], s.selectedClipIds.includes(c.id), pps(), index));
        });
      t.row.append(head, t.lane);
      content.append(t.row);
    });
    // keep ruler/audio first
    content.prepend(a.row);
    content.prepend(r.row);

    // add-track affordance row
    const add = document.createElement('div');
    add.className = 'row row--add';
    add.style.width = `${HEAD_W + laneW()}px`;
    const addBtn = document.createElement('button');
    addBtn.className = 'btn btn--ghost';
    addBtn.textContent = '＋ 新增分鏡軌';
    addBtn.addEventListener('click', () => hooks.addTrack());
    add.append(addBtn);
    content.append(add);

    playheadEl = document.createElement('div');
    playheadEl.className = 'playhead';
    content.append(playheadEl);
    updatePlayhead();

    viewport.scrollLeft = s.scrollLeft;
    viewport.scrollTop = scrollTop;
    paint();
    hooks.afterRender?.(api);
  }

  const unsubscribe = store.subscribe(() => {
    if (renderKey() !== lastKey) render();
    else updatePlayhead();
  });

  viewport.addEventListener('scroll', () => {
    store.state.scrollLeft = viewport.scrollLeft;
    paint();
  });

  viewport.addEventListener(
    'wheel',
    (e) => {
      if (e.altKey) {
        e.preventDefault();
        markAltUsed();
        const rect = viewport.getBoundingClientRect();
        const pointerX = e.clientX - rect.left - HEAD_W;
        const next = zoomAt({ pps: pps(), scrollLeft: viewport.scrollLeft }, pointerX, e.deltaY < 0 ? 1.15 : 1 / 1.15);
        store.state.scrollLeft = next.scrollLeft;
        store.patch({ pixelsPerSecond: next.pps });
      } else if (e.ctrlKey) {
        e.preventDefault(); // also keeps the browser from zooming the page
        viewport.scrollTop += e.deltaY;
      } else if (!e.shiftKey && e.deltaY !== 0) {
        e.preventDefault();
        viewport.scrollLeft += e.deltaY;
      }
    },
    { passive: false },
  );

  const api: Timeline = {
    el,
    viewport,
    content,
    render,
    paint,
    timeAtClientX,
    laneEl: (trackId) => content.querySelector<HTMLElement>(`.lane--track[data-track-id="${trackId}"]`),
    destroy: () => unsubscribe(),
  };
  return api;
}
