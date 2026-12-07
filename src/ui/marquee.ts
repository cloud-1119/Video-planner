import type { TClip } from '../timeline/ops';

export interface LaneBounds {
  trackId: string;
  top: number;
  bottom: number;
}

/** Corners of the dragged rectangle: seconds horizontally, pixels vertically. */
export interface MarqueeRect {
  t0: number;
  y0: number;
  t1: number;
  y1: number;
}

/** Ids of the clips the rectangle touches. */
export function clipsInMarquee(clips: TClip[], lanes: LaneBounds[], r: MarqueeRect): string[] {
  const [from, to] = [Math.min(r.t0, r.t1), Math.max(r.t0, r.t1)];
  const [top, bottom] = [Math.min(r.y0, r.y1), Math.max(r.y0, r.y1)];
  const touched = new Set(lanes.filter((l) => l.top < bottom && l.bottom > top).map((l) => l.trackId));
  return clips.filter((c) => touched.has(c.trackId) && c.start < to && c.end > from).map((c) => c.id);
}

export function toggleId(ids: string[], id: string): string[] {
  return ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
}
