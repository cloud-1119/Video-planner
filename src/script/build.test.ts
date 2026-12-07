import { describe, it, expect } from 'vitest';
import { buildScript, renderScriptJson } from './build';
import { sampleFiles, sampleProject, S01_BODY } from './fixtures';
import { splitSections } from './sections';

const build = () => buildScript(sampleProject(), sampleFiles());

describe('script.json', () => {
  // spectra-scenario: ai-script-export / Clips on two tracks are merged in time order
  it('orders by start, then by track order', () => {
    const p = sampleProject();
    p.clips = [
      { id: 'd', trackId: 't2', mdPath: 'd.md', start: 31, end: 35 },
      { id: 'b', trackId: 't1', mdPath: 'b.md', start: 12.4, end: 31 },
      { id: 'c', trackId: 't1', mdPath: 'c.md', start: 31, end: 40 },
      { id: 'a', trackId: 't2', mdPath: 'a.md', start: 0, end: 12.4 },
    ];
    expect(buildScript(p, {}).clips.map((c) => [c.index, c.id])).toEqual([[1, 'a'], [2, 'b'], [3, 'c'], [4, 'd']]);
  });

  // spectra-scenario: ai-script-export / Clip object for a storyboard file
  // spectra-scenario: ai-script-export / Clip object for a storyboard file / clip S01
  it('describes clip S01 with every field in order', () => {
    const clip = JSON.parse(renderScriptJson(build())).clips[1];
    const expected = {
      index: 2, id: 'c1', trackId: 't1', track: '分鏡 1', mdPath: 'storyboards/S01.md', label: 'S01 前奏', missing: false,
      start: 12.4, end: 31, duration: 18.6, startTime: '00:12.400', endTime: '00:31.000', startFrame: 372, endFrame: 930,
      startBarBeat: '6.4', endBarBeat: '16.2', frontmatter: { id: 'S01', title: '前奏', tags: ['night', 'slow'] },
      body: S01_BODY, sections: splitSections(S01_BODY),
    };
    expect(clip).toEqual(expected);
    expect(Object.keys(clip)).toEqual(Object.keys(expected));
  });

  it('has the documented top level', () => {
    const j = JSON.parse(renderScriptJson(build()));
    expect(Object.keys(j)).toEqual(['format', 'formatVersion', 'title', 'audio', 'settings', 'length', 'tracks', 'clips']);
    expect(j).toMatchObject({ format: 'mv-planner-script', formatVersion: 1, length: 222.5 });
    expect(Object.keys(j.settings)).toHaveLength(7);
    expect(buildScript({ ...sampleProject(), audio: null }, {}).length).toBe(180);
  });

  it('marks a missing file', () => {
    expect(build().clips[2]).toMatchObject({ missing: true, frontmatter: null, body: null, sections: [], label: 'S03' });
  });

  it('keeps the whole file as body when the frontmatter is invalid', () => {
    const bad = '---\n: [\n---\n文';
    const clip = buildScript(sampleProject(), { 'storyboards/S01.md': bad }).clips[1];
    expect(clip).toMatchObject({ frontmatter: null, body: bad, missing: false });
  });

  // spectra-scenario: ai-script-export / Same input gives the same file
  it('is deterministic', () => {
    expect(renderScriptJson(build())).toBe(renderScriptJson(build()));
  });
});
