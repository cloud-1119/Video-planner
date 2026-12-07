import { describe, it, expect } from 'vitest';
import { buildScript, renderScriptMd } from './build';
import { sampleFiles, sampleProject } from './fixtures';

const EXPECTED = `<!-- 此檔由 MV Planner 自動產生，請勿直接修改：分鏡內容請編輯 storyboards/ 內的 .md 檔，此檔會在下次存檔或匯出時覆寫。 -->
# 夜行 — AI 時序腳本

## 專案設定

- 音訊：audio/song.mp3（03:42.500）
- 畫面：1920×1080，30 fps
- 節拍：120 BPM，每小節 4 拍，第一拍 00:00.500
- 分鏡：3 個（軌道：分鏡 1、分鏡 2）

## 全域風格

霓虹夜景，低飽和藍紫色調

## 時間軸總覽

| # | 時間 | 影格 | 小節.拍 | 軌道 | 分鏡 |
| --- | --- | --- | --- | --- | --- |
| 1 | 00:00.000 – 00:12.400 | 0–372 | — – 6.4 | 分鏡 2 | 開場 |
| 2 | 00:12.400 – 00:31.000 | 372–930 | 6.4 – 16.2 | 分鏡 1 | S01 前奏 |
| 3 | 00:31.000 – 00:40.000 | 930–1200 | 16.2 – 20.4 | 分鏡 1 | S03 |

## 分鏡內容

### 1. 開場

- 時間：00:00.000 – 00:12.400（12.400 秒）
- 影格：0–372
- 小節.拍：— – 6.4
- 軌道：分鏡 2
- 檔案：storyboards/S02.md

#### 開場

黑畫面淡入

### 2. S01 前奏

- 時間：00:12.400 – 00:31.000（18.600 秒）
- 影格：372–930
- 小節.拍：6.4 – 16.2
- 軌道：分鏡 1
- 檔案：storyboards/S01.md
- tags：night、slow

##### 要素

###### 文字

歌詞：夜行

##### 行為

###### 特效

鏡頭緩慢推進

### 3. S03

- 時間：00:31.000 – 00:40.000（9.000 秒）
- 影格：930–1200
- 小節.拍：16.2 – 20.4
- 軌道：分鏡 1
- 檔案：storyboards/S03.md

> 檔案遺失：storyboards/S03.md
`;

describe('script.md', () => {
  // spectra-scenario: ai-script-export / Full script for a small project
  // spectra-scenario: ai-script-export / Full script for a small project / three clips, one missing
  it('matches the documented example line for line', () => {
    expect(renderScriptMd(buildScript(sampleProject(), sampleFiles())).split('\n')).toEqual(EXPECTED.split('\n'));
  });

  // spectra-scenario: ai-script-export / Script without tempo, audio or style
  it('omits tempo columns, audio and style', () => {
    const p = sampleProject();
    p.audio = null;
    p.settings = { ...p.settings, bpm: null, style: '' };
    const md = renderScriptMd(buildScript(p, sampleFiles()));
    expect(md).toContain('- 音訊：無');
    expect(md).toContain('- 節拍：未設定');
    expect(md).not.toContain('## 全域風格');
    expect(md).not.toContain('小節.拍');
  });

  it('handles no clips, empty content, a pipe in a label and other frontmatter values', () => {
    const p = sampleProject();
    p.clips = [];
    expect(renderScriptMd(buildScript(p, {})).match(/（尚無分鏡）/g)).toHaveLength(2);
    p.clips = [{ id: 'c', trackId: 't1', mdPath: 'a.md', start: 0, end: 1 }];
    const md = renderScriptMd(buildScript(p, { 'a.md': '---\ntitle: a|b\nn: 3\ne: ""\nl: []\n---\n## 空\n' }));
    expect(md).toContain('| a\\|b |');
    expect(md).toContain('- n：3\n\n（尚未填寫內容）');
    expect(md).not.toContain('- e：');
    expect(md).not.toContain('- l：');
  });
});
