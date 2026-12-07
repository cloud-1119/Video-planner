import { describe, it, expect } from 'vitest';
import { nodeInfoFromText, nodeLines } from './model';
import { S01_NODE_FILE } from './fixtures';

describe('node content', () => {
  // spectra-scenario: storyboard-flowchart / Summaries from a template-based file
  // spectra-scenario: storyboard-flowchart / Summaries from a template-based file / scene, effect, no transition
  it('shows label, time, scene and effect', () => {
    expect(nodeLines({ start: 0, end: 12.4 }, nodeInfoFromText(S01_NODE_FILE, 'S01.md'))).toEqual([
      'S01 前奏', '00:00.000–00:12.400', '場景：霓虹街道，雨夜反光的柏油路面與招…', '特效：鏡頭緩慢推進',
    ]);
  });

  // spectra-scenario: storyboard-flowchart / Missing file
  it('marks a missing file', () => {
    const info = nodeInfoFromText(null, 'S03.md');
    expect(info.missing).toBe(true);
    expect(nodeLines({ start: 31, end: 40 }, info)).toEqual(['S03', '00:31.000–00:40.000', '檔案遺失']);
  });

  it('strips list markers and cuts only above 16 code points', () => {
    const info = nodeInfoFromText(`## 場景\n1. ${'甲'.repeat(16)}\n## 特效\n* ${'😀'.repeat(17)}`, 'a.md');
    const lines = nodeLines({ start: 0, end: 1 }, info);
    expect(lines[2]).toBe(`場景：${'甲'.repeat(16)}`);
    expect(lines[3]).toBe(`特效：${'😀'.repeat(16)}…`);
  });

  it('has two lines when the three headings are absent', () => {
    expect(nodeLines({ start: 0, end: 1 }, nodeInfoFromText('## 道具\n傘', 'a.md'))).toHaveLength(2);
  });
});
