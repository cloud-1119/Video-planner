import type { Project } from '../model/project';
import { DEFAULT_SETTINGS } from '../model/settings';

export const S01_BODY = ['## 要素', '<!-- 文字、文字排版 -->', '### 文字', '歌詞：夜行', '### 物件', '<!-- 色彩 -->', '## 行為', '### 特效', '鏡頭緩慢推進', ''].join('\n');
export const S01_FILE = `---\nid: S01\ntitle: 前奏\ntags: [night, slow]\n---\n${S01_BODY}`;

/** The "three clips, one missing" project of the ai-script-export spec. */
export const sampleProject = (): Project => ({
  version: 1,
  title: '夜行',
  audio: { path: 'audio/song.mp3', duration: 222.5 },
  settings: { ...DEFAULT_SETTINGS, bpm: 120, firstBeat: 0.5, style: '霓虹夜景，低飽和藍紫色調' },
  tracks: [{ id: 't1', name: '分鏡 1' }, { id: 't2', name: '分鏡 2' }],
  clips: [
    { id: 'c3', trackId: 't1', mdPath: 'storyboards/S03.md', start: 31, end: 40 },
    { id: 'c1', trackId: 't1', mdPath: 'storyboards/S01.md', start: 12.4, end: 31 },
    { id: 'c2', trackId: 't2', mdPath: 'storyboards/S02.md', start: 0, end: 12.4 },
  ],
});

export const sampleFiles = (): Record<string, string | null> => ({
  'storyboards/S01.md': S01_FILE,
  'storyboards/S02.md': '# 開場\n黑畫面淡入\n',
  'storyboards/S03.md': null,
});
