export interface Peak {
  min: number;
  max: number;
}

/** Min/max sample value per bucket, across all channels. Pure function of its inputs. */
export function computePeaks(channels: ArrayLike<number>[], buckets: number): Peak[] {
  const out: Peak[] = [];
  const n = channels.length ? channels[0].length : 0;
  for (let b = 0; b < buckets; b++) {
    const from = Math.floor((b * n) / buckets);
    const to = Math.max(from + 1, Math.floor(((b + 1) * n) / buckets));
    let min = Infinity;
    let max = -Infinity;
    for (const ch of channels) {
      for (let i = from; i < to && i < n; i++) {
        const v = ch[i];
        if (v < min) min = v;
        if (v > max) max = v;
      }
    }
    out.push(min === Infinity ? { min: 0, max: 0 } : { min, max });
  }
  return out;
}

export const BASE_BUCKETS_PER_SECOND = 500;

/** Aggregates base peaks into one {min,max} for the time range [t0, t1). */
export function peaksForRange(base: Peak[], duration: number, t0: number, t1: number): Peak | null {
  if (!base.length || duration <= 0) return null;
  const per = base.length / duration;
  const i0 = Math.max(0, Math.floor(t0 * per));
  const i1 = Math.min(base.length, Math.max(i0 + 1, Math.ceil(t1 * per)));
  if (i0 >= base.length) return null;
  let min = Infinity;
  let max = -Infinity;
  for (let i = i0; i < i1; i++) {
    if (base[i].min < min) min = base[i].min;
    if (base[i].max > max) max = base[i].max;
  }
  return { min, max };
}

export function paintWaveform(
  ctx: CanvasRenderingContext2D, w: number, h: number, scrollLeft: number, pps: number,
  base: Peak[], duration: number, color: string,
): void {
  const mid = h / 2;
  ctx.fillStyle = color;
  for (let x = 0; x < w; x++) {
    const t0 = (x + scrollLeft) / pps;
    if (t0 > duration) break;
    const p = peaksForRange(base, duration, t0, (x + 1 + scrollLeft) / pps);
    if (!p) continue;
    const y0 = mid - Math.max(0, p.max) * (mid - 4);
    const y1 = mid - Math.min(0, p.min) * (mid - 4);
    ctx.fillRect(x, y0, 1, Math.max(1, y1 - y0));
  }
}
