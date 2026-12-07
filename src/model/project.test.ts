import { describe, it, expect } from 'vitest';
import { serializeProject, parseProject, round3, type Project } from './project';

const sample: Project = {
  version: 1,
  title: '夜行',
  audio: { path: 'audio/song.mp3', duration: 222.5 },
  settings: { fps: 30, width: 1920, height: 1080, bpm: null, beatsPerBar: 4, firstBeat: 0, style: '' },
  tracks: [{ id: 't1', name: '分鏡 1' }],
  clips: [{ id: 'c1', trackId: 't1', mdPath: 'storyboards/S01.md', start: 12.4, end: 31 }],
};

describe('project file format', () => {
  // spectra-scenario: project-workspace / Serialize a project
  // spectra-scenario: project-workspace / Serialize a project / serialized project
  it('serializes to the documented JSON shape', () => {
    const text = serializeProject(sample);
    expect(JSON.stringify(JSON.parse(text))).toBe(
      '{"version":1,"title":"夜行","audio":{"path":"audio/song.mp3","duration":222.5},"settings":{"fps":30,"width":1920,"height":1080,"bpm":null,"beatsPerBar":4,"firstBeat":0,"style":""},"tracks":[{"id":"t1","name":"分鏡 1"}],"clips":[{"id":"c1","trackId":"t1","mdPath":"storyboards/S01.md","start":12.4,"end":31}]}',
    );
  });

  it('rounds times to 3 decimals and normalizes backslashes in paths', () => {
    const p: Project = {
      ...sample,
      audio: { path: 'audio\\song.mp3', duration: 222.50049 },
      clips: [{ id: 'c1', trackId: 't1', mdPath: 'storyboards\\S01.md', start: 12.40004, end: 30.9996 }],
    };
    const out = JSON.parse(serializeProject(p));
    expect(out.audio).toEqual({ path: 'audio/song.mp3', duration: 222.5 });
    expect(out.clips[0]).toMatchObject({ mdPath: 'storyboards/S01.md', start: 12.4, end: 31 });
    expect(round3(1.0005)).toBeCloseTo(1.001, 5);
  });

  it('round-trips through parseProject', () => {
    const r = parseProject(serializeProject(sample));
    expect(r).toEqual({ ok: true, project: sample });
  });

  it('accepts a project with null audio', () => {
    const r = parseProject(serializeProject({ ...sample, audio: null }));
    expect(r.ok).toBe(true);
  });
});

describe('project validation', () => {
  const err = (text: string | null) => {
    const r = parseProject(text);
    if (r.ok) throw new Error('expected failure');
    return r.error;
  };
  const withClip = (clip: object, tracks = [{ id: 't1', name: 'a' }]) =>
    JSON.stringify({ version: 1, title: 'x', audio: null, tracks, clips: [clip] });

  // spectra-scenario: project-workspace / Reject an invalid project file / validation failures
  it('file absent', () => expect(err(null)).toBe('找不到 project.mvplan.json'));
  it('not json', () => expect(err('{not json')).toBe('專案檔不是有效的 JSON'));
  it('version 2', () => expect(err('{"version":2,"title":"x"}')).toBe('不支援的專案版本：2'));
  it('start after end', () =>
    expect(err(withClip({ id: 'c1', trackId: 't1', mdPath: 'a.md', start: 10, end: 8 }))).toBe('分鏡 c1 的時間區間無效'));
  it('clip on unknown track', () =>
    expect(err(withClip({ id: 'c1', trackId: 'zz', mdPath: 'a.md', start: 1, end: 8 }))).toBe('分鏡 c1 指向不存在的軌道'));
  it('missing required fields', () => {
    expect(err('{"version":1}')).toContain('專案檔欄位無效');
    expect(err('[]')).toContain('專案檔欄位無效');
  });
});

describe('project settings in the project file', () => {
  const withSettings = (settings?: unknown) =>
    JSON.stringify({ version: 1, title: 'x', audio: null, ...(settings === undefined ? {} : { settings }), tracks: [], clips: [] });
  const defaults = { fps: 30, width: 1920, height: 1080, bpm: null, beatsPerBar: 4, firstBeat: 0, style: '' };

  // spectra-scenario: project-workspace / Open a project file written before settings existed
  it('opens a file without settings using the defaults', () => {
    const r = parseProject(withSettings());
    expect(r.ok && r.project.settings).toEqual(defaults);
  });

  // spectra-scenario: project-workspace / Settings values in the project file
  // spectra-scenario: project-workspace / Settings values in the project file / settings read outcomes
  const ok: Array<[unknown, object]> = [
    [{ fps: 60 }, { ...defaults, fps: 60 }],
    [{ bpm: null }, defaults],
  ];
  for (const [input, expected] of ok) {
    it(`accepts ${JSON.stringify(input)}`, () => {
      const r = parseProject(withSettings(input));
      expect(r.ok && r.project.settings).toEqual(expected);
    });
  }
  const bad: Array<[unknown, string]> = [
    [{ fps: 0 }, 'settings.fps'],
    [{ width: '1920' }, 'settings.width'],
    [{ bpm: 500 }, 'settings.bpm'],
    [{ style: 3 }, 'settings.style'],
    ['fast', 'settings'],
  ];
  for (const [input, field] of bad) {
    it(`rejects ${JSON.stringify(input)}`, () => {
      expect(parseProject(withSettings(input))).toEqual({ ok: false, error: `專案檔欄位無效：${field}` });
    });
  }

  it('rounds bpm and firstBeat to 3 decimals when writing', () => {
    const out = JSON.parse(serializeProject({ ...sample, settings: { ...defaults, bpm: 128.00049, firstBeat: 0.4567 } }));
    expect(out.settings).toMatchObject({ bpm: 128, firstBeat: 0.457 });
  });
});
