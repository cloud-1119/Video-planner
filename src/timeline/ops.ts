import { round3 } from '../model/project';

export interface TClip {
  id: string;
  trackId: string;
  start: number;
  end: number;
}

export const MIN_LEN = 0.5;
export const DEFAULT_CLIP_LEN = 5;
export const DEFAULT_TIMELINE_LEN = 180;
export const SNAP_PIXELS = 8;
export const NO_SPACE = '此位置空間不足';

const EPS = 1e-9;
const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);
const onTrack = (clips: TClip[], trackId: string, exceptId?: string) =>
  clips.filter((c) => c.trackId === trackId && c.id !== exceptId).sort((a, b) => a.start - b.start);

export function drawnLength(audioDuration: number | null, clips: TClip[]): number {
  const base = audioDuration ?? DEFAULT_TIMELINE_LEN;
  return clips.reduce((m, c) => Math.max(m, c.end), base);
}

export function outOfRange(audioDuration: number | null, clips: TClip[]): { from: number; to: number } | null {
  const base = audioDuration ?? DEFAULT_TIMELINE_LEN;
  const to = drawnLength(audioDuration, clips);
  return to > base + EPS ? { from: base, to } : null;
}

export type PlaceResult = { ok: true; start: number; end: number } | { ok: false; reason: string };

export function placeClip(clips: TClip[], trackId: string, start: number, limit: number): PlaceResult {
  const list = onTrack(clips, trackId);
  let s = clamp(start, 0, limit);
  for (const c of list) {
    if (c.start <= s + EPS && s < c.end - EPS) s = c.end;
  }
  const next = list.find((c) => c.start >= s - EPS);
  const gap = (next ? next.start : limit) - s;
  if (gap < MIN_LEN - EPS) return { ok: false, reason: NO_SPACE };
  return { ok: true, start: round3(s), end: round3(s + Math.min(DEFAULT_CLIP_LEN, gap)) };
}

export interface MoveResult {
  trackId: string;
  start: number;
  end: number;
}

export function moveClip(
  clips: TClip[], id: string, targetTrackId: string, desiredStart: number, limit: number,
): MoveResult {
  const clip = clips.find((c) => c.id === id);
  if (!clip) throw new Error(`unknown clip ${id}`);
  const len = clip.end - clip.start;
  const others = onTrack(clips, targetTrackId, id);

  if (targetTrackId === clip.trackId) {
    const prev = others.filter((c) => c.end <= clip.start + EPS).reduce((m, c) => Math.max(m, c.end), 0);
    const nextClip = others.find((c) => c.start >= clip.end - EPS);
    const hi = nextClip ? nextClip.start : Math.max(limit, clip.end);
    const start = clamp(desiredStart, prev, Math.max(prev, hi - len));
    return { trackId: targetTrackId, start: round3(start), end: round3(start + len) };
  }

  const gaps: Array<[number, number]> = [];
  let cursor = 0;
  for (const o of others) {
    gaps.push([cursor, o.start]);
    cursor = Math.max(cursor, o.end);
  }
  gaps.push([cursor, limit]);
  let best: { pos: number; dist: number } | null = null;
  for (const [gs, ge] of gaps) {
    if (ge - gs < len - EPS) continue;
    const pos = clamp(desiredStart, gs, ge - len);
    const dist = Math.abs(pos - desiredStart);
    if (!best || dist < best.dist) best = { pos, dist };
  }
  if (!best) return moveClip(clips, id, clip.trackId, desiredStart, limit);
  return { trackId: targetTrackId, start: round3(best.pos), end: round3(best.pos + len) };
}

export function resizeClip(
  clips: TClip[], id: string, edge: 'start' | 'end', newTime: number, limit: number,
): { start: number; end: number } {
  const clip = clips.find((c) => c.id === id);
  if (!clip) throw new Error(`unknown clip ${id}`);
  const others = onTrack(clips, clip.trackId, id);
  if (edge === 'end') {
    const next = others.find((c) => c.start >= clip.end - EPS);
    const lo = clip.start + MIN_LEN;
    const hi = Math.max(lo, next ? next.start : Math.max(limit, clip.end));
    return { start: round3(clip.start), end: round3(clamp(newTime, lo, hi)) };
  }
  const prev = others.filter((c) => c.end <= clip.start + EPS).reduce((m, c) => Math.max(m, c.end), 0);
  const hi = clip.end - MIN_LEN;
  return { start: round3(clamp(newTime, Math.min(prev, hi), hi)), end: round3(clip.end) };
}

export function snapThreshold(pixelsPerSecond: number): number {
  return SNAP_PIXELS / pixelsPerSecond;
}

function nearestDelta(value: number, targets: number[], threshold: number): number | null {
  let best: number | null = null;
  for (const t of targets) {
    const d = t - value;
    if (Math.abs(d) <= threshold + EPS && (best === null || Math.abs(d) < Math.abs(best))) best = d;
  }
  return best;
}

export function snapValue(value: number, targets: number[], threshold: number, disabled = false): number {
  if (disabled) return value;
  const d = nearestDelta(value, targets, threshold);
  return d === null ? value : value + d;
}

export function snapMove(
  start: number, length: number, targets: number[], threshold: number, disabled = false,
): number {
  if (disabled) return start;
  const ds = nearestDelta(start, targets, threshold);
  const de = nearestDelta(start + length, targets, threshold);
  if (ds === null && de === null) return start;
  if (ds === null) return start + (de as number);
  if (de === null) return start + ds;
  return start + (Math.abs(ds) <= Math.abs(de) ? ds : de);
}
