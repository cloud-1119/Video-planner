import { describe, it, expect } from 'vitest';
import { clipNodeLines, nodeInfoFromText } from './model';

const clip = { id: 'a', trackId: 't', mdPath: 'storyboards/S03.md', start: 31, end: 40 };

describe('clipNodeLines', () => {
  it('gives the node lines of a read file', () => {
    const info = nodeInfoFromText('---\nid: S03\ntitle: 副歌\n---\n### 特效\n粒子爆散\n', 'S03.md');
    expect(clipNodeLines(clip, info)).toEqual(['S03 副歌', '00:31.000–00:40.000', '特效：粒子爆散']);
  });

  it('marks a missing file', () => {
    expect(clipNodeLines(clip, nodeInfoFromText(null, 'S03.md'))).toEqual(['S03', '00:31.000–00:40.000', '檔案遺失']);
  });

  it('uses the file name before the file has been read', () => {
    expect(clipNodeLines(clip, undefined)).toEqual(['S03', '00:31.000–00:40.000']);
  });
});
