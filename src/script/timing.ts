import type { ProjectSettings } from '../model/settings';

export function frameAt(t: number, fps: number): number {
  return Math.round(t * fps);
}

/** `<bar>.<beat>` counted from the first beat, or null before it or without a tempo. */
export function barBeatAt(t: number, s: Pick<ProjectSettings, 'bpm' | 'beatsPerBar' | 'firstBeat'>): string | null {
  if (s.bpm === null || t < s.firstBeat) return null;
  const n = Math.floor(((t - s.firstBeat) * s.bpm) / 60 + 0.000001);
  return `${Math.floor(n / s.beatsPerBar) + 1}.${(n % s.beatsPerBar) + 1}`;
}
