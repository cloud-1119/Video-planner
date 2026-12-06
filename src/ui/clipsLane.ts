import type { Clip } from '../model/project';
import type { ClipRuntime } from '../app/store';
import { formatTime } from './timeFormat';

export function renderClipEl(clip: Clip, info: ClipRuntime | undefined, selected: boolean, pps: number, index: number): HTMLElement {
  const el = document.createElement('div');
  el.className = 'clip';
  if (selected) el.classList.add('clip--selected');
  if (info?.missing) el.classList.add('clip--missing');
  el.dataset.clipId = clip.id;
  el.style.left = `${clip.start * pps}px`;
  el.style.width = `${Math.max(2, (clip.end - clip.start) * pps)}px`;

  const num = document.createElement('span');
  num.className = 'clip__num';
  num.textContent = String(index + 1).padStart(2, '0');
  const label = document.createElement('span');
  label.className = 'clip__label';
  label.textContent = info?.label ?? clip.mdPath;
  const time = document.createElement('span');
  time.className = 'clip__time';
  time.textContent = `${formatTime(clip.start)}–${formatTime(clip.end)}`;
  const brackets = document.createElement('span');
  brackets.className = 'clip__brackets';
  const edgeL = document.createElement('span');
  edgeL.className = 'clip__edge clip__edge--l';
  edgeL.dataset.edge = 'start';
  const edgeR = document.createElement('span');
  edgeR.className = 'clip__edge clip__edge--r';
  edgeR.dataset.edge = 'end';
  el.append(num, label, time, brackets, edgeL, edgeR);
  el.title = info?.missing ? `檔案遺失：${clip.mdPath}` : clip.mdPath;
  return el;
}
