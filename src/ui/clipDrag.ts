import { moveClip, resizeClip, snapMove, snapThreshold, snapValue, type TClip } from '../timeline/ops';

export type DragKind = 'move' | 'resize-start' | 'resize-end';

export interface DragInput {
  kind: DragKind;
  clips: TClip[];
  clipId: string;
  /** Horizontal pointer movement since the drag began, in pixels. */
  dxPx: number;
  /** Track under the pointer (move only). */
  targetTrackId: string;
  pixelsPerSecond: number;
  playhead: number;
  timelineLimit: number;
  /** Alt held: snapping disabled. */
  alt: boolean;
}

export interface DragResult {
  trackId: string;
  start: number;
  end: number;
}

/** Converts a pixel drag into a clip position by applying snapping and the placement rules. */
export function computeDrag(i: DragInput): DragResult {
  const clip = i.clips.find((c) => c.id === i.clipId);
  if (!clip) throw new Error(`unknown clip ${i.clipId}`);
  const dt = i.dxPx / i.pixelsPerSecond;
  const th = snapThreshold(i.pixelsPerSecond);
  const targets = [0, i.playhead];
  for (const c of i.clips) if (c.id !== clip.id) targets.push(c.start, c.end);

  if (i.kind === 'move') {
    const len = clip.end - clip.start;
    const desired = snapMove(clip.start + dt, len, targets, th, i.alt);
    return moveClip(i.clips, clip.id, i.targetTrackId, desired, i.timelineLimit);
  }
  if (i.kind === 'resize-end') {
    const t = snapValue(clip.end + dt, targets, th, i.alt);
    return { trackId: clip.trackId, ...resizeClip(i.clips, clip.id, 'end', t, i.timelineLimit) };
  }
  const t = snapValue(clip.start + dt, targets, th, i.alt);
  return { trackId: clip.trackId, ...resizeClip(i.clips, clip.id, 'start', t, i.timelineLimit) };
}

export const DRAG_THRESHOLD_PX = 3;

/** True once the pointer has moved far enough (in any direction) for a click to become a drag. */
export function exceedsDragThreshold(dx: number, dy: number): boolean {
  return Math.hypot(dx, dy) >= DRAG_THRESHOLD_PX;
}
