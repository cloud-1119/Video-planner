import { describe, it, expect } from 'vitest';
import { splitSections } from './sections';

describe('splitSections', () => {
  // spectra-scenario: ai-script-export / Split a template-based body
  // spectra-scenario: ai-script-export / Split a template-based body / template headings with hints
  it('splits template headings and drops hint comments', () => {
    const body = ['## 要素', '<!-- 文字、文字排版 -->', '### 文字', '歌詞：夜行', '### 物件', '<!-- 色彩 -->', '## 行為', '### 特效', '鏡頭緩慢推進'].join('\n');
    expect(splitSections(body)).toEqual([
      { heading: '要素', level: 2, path: ['要素'], text: '' },
      { heading: '文字', level: 3, path: ['要素', '文字'], text: '歌詞：夜行' },
      { heading: '物件', level: 3, path: ['要素', '物件'], text: '' },
      { heading: '行為', level: 2, path: ['行為'], text: '' },
      { heading: '特效', level: 3, path: ['行為', '特效'], text: '鏡頭緩慢推進' },
    ]);
  });

  // spectra-scenario: ai-script-export / Heading inside a code block
  it('ignores headings and keeps comments inside fenced code', () => {
    const code = '```\n# not a heading\n<!-- kept -->\n```';
    expect(splitSections(`## 特效\n${code}`)).toEqual([{ heading: '特效', level: 2, path: ['特效'], text: code }]);
    const tilde = '~~~\n```\n# no\n~~~';
    expect(splitSections(`## a\n${tilde}`)[0].text).toBe(tilde);
  });

  it('keeps non-empty text before the first heading only', () => {
    expect(splitSections('前言\r\n# 甲')[0]).toEqual({ heading: null, level: 0, path: [], text: '前言' });
    expect(splitSections('<!-- 提示\n多行 -->\n\n# 甲')).toHaveLength(1);
  });

  it('removes comments spanning lines, including headings inside them', () => {
    expect(splitSections('# 甲\n前 <!-- x\n# 乙\n--> 後')).toEqual([{ heading: '甲', level: 1, path: ['甲'], text: '前 \n\n 後' }]);
  });
});

describe('splitSections with unbalanced markup', () => {
  it('keeps <!-- in inline code and an unclosed <!--', () => {
    expect(splitSections('用 `<!--` 包起來\n## 行為\n推進 -->').map((s) => s.text)).toEqual(['用 `<!--` 包起來', '推進 -->']);
    expect(splitSections('甲 <!-- 沒收尾\n## 行為\n乙').map((s) => s.text)).toEqual(['甲 <!-- 沒收尾', '乙']);
  });
  it('closes an unterminated code fence', () => {
    expect(splitSections('## a\n````\ncode')[0].text).toBe('````\ncode\n````');
  });
});
