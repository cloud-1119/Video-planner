import { describe, it, expect } from 'vitest';
import { buildFlowchart, nodeInfoFromText } from './model';
import { renderMermaid } from './mermaid';
import { S01_NODE_FILE } from './fixtures';
import type { Project } from '../model/project';
import { DEFAULT_SETTINGS } from '../model/settings';

const project: Project = {
  version: 1, title: 't', audio: null, settings: { ...DEFAULT_SETTINGS },
  tracks: [{ id: 't1', name: '分鏡 1' }, { id: 't2', name: '分鏡 2' }, { id: 't3', name: '分鏡 3' }],
  clips: [
    { id: 'a', trackId: 't1', mdPath: 'storyboards/S01.md', start: 0, end: 12.4 },
    { id: 'b', trackId: 't1', mdPath: 'storyboards/S02.md', start: 12.4, end: 31 },
    { id: 'c', trackId: 't2', mdPath: 'storyboards/S03.md', start: 31, end: 40 },
  ],
};

const EXPECTED = `%% 此檔由 MV Planner 自動產生，請勿直接修改：會在下次存檔或匯出時覆寫。
flowchart LR
  subgraph lane1["分鏡 1"]
    n1["S01 前奏<br/>00:00.000–00:12.400<br/>場景：霓虹街道，雨夜反光的柏油路面與招…<br/>特效：鏡頭緩慢推進"]
    n2["S02 主歌<br/>00:12.400–00:31.000"]
    n1 --> n2
  end
  subgraph lane2["分鏡 2"]
    n3["S03<br/>00:31.000–00:40.000<br/>檔案遺失"]
  end
  subgraph lane3["分鏡 3"]
    lane3_empty["（尚無分鏡）"]
  end
  classDef missing stroke-dasharray: 5 5
  class n3 missing
`;

describe('mermaid text', () => {
  // spectra-scenario: flowchart-export / Mermaid text for two tracks
  // spectra-scenario: flowchart-export / Mermaid text for two tracks / three clips, one empty track, one missing file
  it('matches the documented example', () => {
    const model = buildFlowchart(project, {
      a: nodeInfoFromText(S01_NODE_FILE, 'S01.md'),
      b: nodeInfoFromText('---\nid: S02\ntitle: 主歌\n---\n內容', 'S02.md'),
      c: nodeInfoFromText(null, 'S03.md'),
    });
    expect(renderMermaid(model).split('\n')).toEqual(EXPECTED.split('\n'));
  });

  // spectra-scenario: flowchart-export / Characters that Mermaid would misread
  it('escapes quotes and angle brackets', () => {
    const model = buildFlowchart(project, { a: nodeInfoFromText(`---\ntitle: '"夜"<前奏>'\n---\n`, 'x.md') });
    expect(renderMermaid(model)).toContain('n1["#quot;夜#quot;#lt;前奏#gt;<br/>');
  });

  // spectra-scenario: flowchart-export / Characters that Mermaid would misread
  it('escapes # so that #1; stays visible', () => {
    const model = buildFlowchart(project, { a: nodeInfoFromText(`---
title: '#1; "x"'
---
`, 'x.md') });
    expect(renderMermaid(model)).toContain('n1["#35;1; #quot;x#quot;<br/>');
  });
});
