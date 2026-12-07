import { describe, it, expect } from 'vitest';
import { parseMd, writeMd, setFrontmatterValue } from './frontmatter';
import { clipLabel } from './label';
import { DEFAULT_TEMPLATE, instantiateTemplate } from './template';
import { nextStoryboardId, uniqueFileName } from './naming';

describe('frontmatter parsing', () => {
  // spectra-scenario: storyboard-template / File without frontmatter
  it('treats a file without --- as all body', () => {
    const p = parseMd('# 開場\n內容');
    expect(p.data).toBeNull();
    expect(p.body).toBe('# 開場\n內容');
    expect(p.frontmatterError).toBe(false);
  });
  it('requires the first line to be exactly ---', () => {
    expect(parseMd('\n---\na: 1\n---\nx').data).toBeNull();
    expect(parseMd('---\na: 1\nno closing').data).toBeNull();
  });
  it('parses valid frontmatter and body', () => {
    const p = parseMd('---\nid: S01\ntitle: 前奏\n---\n正文\n');
    expect(p.data).toEqual({ id: 'S01', title: '前奏' });
    expect(p.body).toBe('正文\n');
  });
  it('handles CRLF files', () => {
    const p = parseMd('---\r\nid: S01\r\n---\r\n正文');
    expect(p.data).toEqual({ id: 'S01' });
    expect(p.body).toBe('正文');
  });
  // spectra-scenario: storyboard-template / Frontmatter parsing
  it('flags invalid YAML, treats whole file as body, keeps the raw block', () => {
    const text = '---\nid: [unclosed\n---\n正文';
    const p = parseMd(text);
    expect(p.frontmatterError).toBe(true);
    expect(p.data).toBeNull();
    expect(p.body).toBe(text);
    expect(p.rawBlock).toBe('---\nid: [unclosed\n---\n');
    expect(p.rest).toBe('正文');
  });
});

describe('writeMd', () => {
  // spectra-scenario: storyboard-editor / Save preserves other frontmatter
  it('updates title, keeps other keys and their order', () => {
    const original = '---\nid: S03\ntitle: 舊標題\nmood: dark\n---\n舊本文\n';
    const out = writeMd(original, { title: '新標題', body: '新本文\n' });
    expect(out).toBe('---\nid: S03\ntitle: 新標題\nmood: dark\n---\n新本文\n');
    expect(Object.keys(parseMd(out).data!)).toEqual(['id', 'title', 'mood']);
  });
  it('adds a title key when missing, and creates frontmatter when absent', () => {
    expect(writeMd('---\nid: S1\n---\nb', { title: 'T', body: 'b' })).toBe('---\nid: S1\ntitle: T\n---\nb');
    expect(writeMd('# x', { title: 'T', body: '# x' })).toBe('---\ntitle: T\n---\n# x');
    expect(writeMd('# x', { title: '', body: '# y' })).toBe('# y');
  });
  it('keeps the raw frontmatter block when it was invalid', () => {
    const original = '---\nid: [oops\n---\n舊';
    expect(writeMd(original, { title: 'ignored', body: '新' })).toBe('---\nid: [oops\n---\n新');
  });
  it('setFrontmatterValue sets a key without touching the body', () => {
    expect(setFrontmatterValue('---\nid: ""\ntitle: ""\n---\n# 內文\n', 'id', 'S02')).toBe(
      '---\nid: S02\ntitle: ""\n---\n# 內文\n',
    );
  });
});

describe('clip label', () => {
  // spectra-scenario: storyboard-template / Label sources
  // spectra-scenario: storyboard-template / Label sources / label derivation
  const label = (md: string, file: string) => clipLabel(parseMd(md), file);
  it('id + title', () => expect(label('---\nid: S01\ntitle: 前奏\n---\nx', 'S01.md')).toBe('S01 前奏'));
  it('empty title falls back to first heading', () =>
    expect(label('---\nid: S02\ntitle: ""\n---\n# 主歌一\n', 'S02.md')).toBe('S02 主歌一'));
  it('no frontmatter, plain text → file name', () => expect(label('純文字', 'intro.md')).toBe('intro'));
  it('title without id', () => expect(label('---\ntitle: 副歌\n---\nx', 'x.md')).toBe('副歌'));
  it('non-string title is ignored', () => expect(label('---\ntitle: 12\n---\nx', 'a.md')).toBe('a'));
});

describe('default template', () => {
  // spectra-scenario: storyboard-template / Template written on project creation
  it('has frontmatter keys and 2 + 11 headings in order', () => {
    const p = parseMd(DEFAULT_TEMPLATE);
    expect(Object.keys(p.data!)).toEqual(['id', 'title', 'tags']);
    const h2 = [...p.body.matchAll(/^## (.+)$/gm)].map((m) => m[1]);
    const h3 = [...p.body.matchAll(/^### (.+)$/gm)].map((m) => m[1]);
    expect(h2).toEqual(['要素', '行為']);
    expect(h3).toEqual([
      '文字', '文字排版', '物件', '場景', '構圖', '光線與氛圍', '素材與參考',
      '特效', '轉場', '強度', '音樂對齊',
    ]);
  });
  it('instantiateTemplate sets id', () => {
    const out = instantiateTemplate(DEFAULT_TEMPLATE, 'S02');
    expect(parseMd(out).data!.id).toBe('S02');
    expect(out).toContain('### 音樂對齊');
  });
  it('instantiateTemplate keeps user headings', () => {
    expect(instantiateTemplate(DEFAULT_TEMPLATE + '\n### 道具\n', 'S01')).toContain('### 道具');
  });
});

describe('naming', () => {
  // spectra-scenario: storyboard-tracks / Next free number
  it('picks the smallest free two-digit number', () => {
    expect(nextStoryboardId(['S01.md', 'S03.md'])).toBe('S02');
    expect(nextStoryboardId([])).toBe('S01');
    expect(nextStoryboardId(['S01.md', 'S02.md'])).toBe('S03');
  });
  // spectra-scenario: storyboard-tracks / Name collision on import
  it('appends the first free suffix', () => {
    expect(uniqueFileName('intro.md', ['intro.md', 'intro-2.md'])).toBe('intro-3.md');
    expect(uniqueFileName('intro.md', ['other.md'])).toBe('intro.md');
    expect(uniqueFileName('intro.md', ['intro.md'])).toBe('intro-2.md');
  });
});

describe('frontmatter that yaml cannot resolve', () => {
  it('is treated as invalid instead of throwing', () => {
    const text = '---\ntitle: *前奏*\n---\n內文';
    expect(parseMd(text)).toMatchObject({ data: null, body: text, frontmatterError: true });
  });
});
