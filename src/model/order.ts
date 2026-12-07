import type { Clip, Project } from './project';
import { round3 } from './round';

/** The order shared by the AI script and the flowchart: start time, then track order. */
export function scriptOrder(project: Project): Clip[] {
  const track = new Map(project.tracks.map((t, i) => [t.id, i]));
  return [...project.clips].sort(
    (a, b) => round3(a.start) - round3(b.start) || (track.get(a.trackId) ?? 0) - (track.get(b.trackId) ?? 0),
  );
}
