import type { AppStore } from '../app/store';
import { clipNodeLines } from '../flowchart/model';
import type { Timeline } from './timeline';

export const HOVER_DELAY_MS = 1500;
const GAP = 12;
const MARGIN = 4;

/** Above the pointer and centred on it; below when there is no room above; kept inside the window sideways. */
export function placeHoverBox(
  pointer: { x: number; y: number },
  box: { width: number; height: number },
  win: { width: number; height: number },
): { left: number; top: number } {
  const left = Math.max(MARGIN, Math.min(pointer.x - box.width / 2, win.width - MARGIN - box.width));
  const above = pointer.y - GAP - box.height;
  return { left, top: above < MARGIN ? pointer.y + GAP : above };
}

export interface ClipHover {
  hide(): void;
  destroy(): void;
}

const clipIdAt = (target: EventTarget | null): string | null =>
  target instanceof Element ? (target.closest<HTMLElement>('.clip')?.dataset.clipId ?? null) : null;

/**
 * Shows a clip's summary box after the mouse rests on it. Listens on `tl.content`, which survives re-renders,
 * and tracks the clip by id because every re-render replaces the clip elements.
 */
export function attachClipHover(tl: Timeline, store: AppStore): ClipHover {
  let clipId: string | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let box: HTMLElement | null = null;
  const pointer = { x: 0, y: 0 };

  const hide = () => {
    clearTimeout(timer);
    clipId = null;
    box?.remove();
    box = null;
  };

  const place = () => {
    if (!box) return;
    const { left, top } = placeHoverBox(
      pointer,
      { width: box.offsetWidth, height: box.offsetHeight },
      { width: window.innerWidth, height: window.innerHeight },
    );
    box.style.left = `${left}px`;
    box.style.top = `${top}px`;
  };

  const show = () => {
    const clip = store.state.project.clips.find((c) => c.id === clipId);
    if (!clip) return;
    box = document.createElement('div');
    box.className = 'clip-hover';
    box.setAttribute('role', 'tooltip');
    for (const line of clipNodeLines(clip, store.state.clipInfo[clip.id])) {
      const row = document.createElement('div');
      row.textContent = line;
      box.append(row);
    }
    document.body.append(box);
    place();
  };

  const onPointer = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    const id = clipIdAt(e.target);
    if (e.buttons !== 0 || id === null) return hide();
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    if (id === clipId) return place();
    hide();
    clipId = id;
    timer = setTimeout(show, HOVER_DELAY_MS);
  };

  const onPointerOut = (e: PointerEvent) => {
    if (clipId !== null && clipIdAt(e.relatedTarget) !== clipId) hide();
  };

  tl.content.addEventListener('pointerover', onPointer);
  tl.content.addEventListener('pointermove', onPointer);
  tl.content.addEventListener('pointerout', onPointerOut);
  // capture phase: clip handlers may stop propagation
  document.addEventListener('pointerdown', hide, true);
  tl.viewport.addEventListener('scroll', hide);
  tl.viewport.addEventListener('wheel', hide, { passive: true });
  window.addEventListener('blur', hide);
  const unsubscribe = store.subscribe(() => {
    if (clipId !== null && !store.state.project.clips.some((c) => c.id === clipId)) hide();
  });

  return {
    hide,
    destroy() {
      hide();
      unsubscribe();
      tl.content.removeEventListener('pointerover', onPointer);
      tl.content.removeEventListener('pointermove', onPointer);
      tl.content.removeEventListener('pointerout', onPointerOut);
      document.removeEventListener('pointerdown', hide, true);
      tl.viewport.removeEventListener('scroll', hide);
      tl.viewport.removeEventListener('wheel', hide);
      window.removeEventListener('blur', hide);
    },
  };
}
