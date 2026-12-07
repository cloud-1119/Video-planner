import { describe, it, expect } from 'vitest';
import { buildFlowchart } from './model';
import type { Project } from '../model/project';
import { DEFAULT_SETTINGS } from '../model/settings';

const clip = (id: string, trackId: string, start: number, end: number) => ({ id, trackId, mdPath: `storyboards/${id}.md`, start, end });
const project = (clips: Project['clips']): Project => ({
  version: 1, title: 't', audio: null, settings: { ...DEFAULT_SETTINGS },
  tracks: [{ id: 't1', name: '分鏡 1' }, { id: 't2', name: '分鏡 2' }], clips,
});
const three = () => project([clip('S01', 't1', 0, 12.4), clip('S02', 't1', 12.4, 31), clip('S03', 't2', 5, 20)]);
const places = (p: Project) =>
  Object.fromEntries(buildFlowchart(p, {}).lanes.flatMap((l) => l.nodes.map((n) => [n.clipId, [n.lane, n.column]])));

describe('flowchart layout', () => {
  // spectra-scenario: storyboard-flowchart / Two tracks in time order
  // spectra-scenario: storyboard-flowchart / Two tracks in time order / three clips on two tracks
  it('assigns lanes, columns and one arrow', () => {
    expect(places(three())).toEqual({ S01: [1, 1], S03: [2, 2], S02: [1, 3] });
    expect(buildFlowchart(three(), {}).edges).toEqual([[1, 3]]);
  });

  // spectra-scenario: storyboard-flowchart / Empty track
  it('keeps an empty lane', () => {
    const m = buildFlowchart(project([clip('S01', 't1', 0, 1), clip('S02', 't1', 1, 2)]), {});
    expect(m.lanes.map((l) => [l.name, l.nodes.length])).toEqual([['分鏡 1', 2], ['分鏡 2', 0]]);
  });

  it('has no nodes without clips', () => {
    expect(buildFlowchart(project([]), {}).lanes.every((l) => l.nodes.length === 0)).toBe(true);
  });

  // spectra-scenario: storyboard-flowchart / Moving a clip reorders the flowchart
  it('reorders after a move', () => {
    const p = three();
    Object.assign(p.clips[2], { start: 40, end: 55 });
    expect(places(p)).toMatchObject({ S03: [2, 3], S02: [1, 2] });
  });
});
