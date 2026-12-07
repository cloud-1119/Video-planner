import { describe, it, expect } from 'vitest';
import { MemoryStorage } from './memoryStorage';
import { NotFoundError } from './storage';

describe('MemoryStorage', () => {
  it('writes, reads and reports existence, creating parent folders', async () => {
    const s = new MemoryStorage();
    expect(await s.isEmpty()).toBe(true);
    await s.writeText('storyboards/S01.md', '你好');
    expect(await s.readText('storyboards/S01.md')).toBe('你好');
    expect(await s.exists('storyboards/S01.md')).toBe(true);
    expect(await s.exists('storyboards')).toBe(true);
    expect(await s.exists('nope.md')).toBe(false);
    expect(await s.isEmpty()).toBe(false);
  });

  it('throws NotFoundError for missing files', async () => {
    const s = new MemoryStorage();
    await expect(s.readText('a.md')).rejects.toBeInstanceOf(NotFoundError);
    await expect(s.getFile('a.md')).rejects.toBeInstanceOf(NotFoundError);
  });

  it('lists direct children of a directory', async () => {
    const s = new MemoryStorage();
    await s.mkdir('audio');
    await s.writeText('storyboards/a.md', '1');
    await s.writeText('storyboards/sub/b.md', '2');
    await s.writeText('project.mvplan.json', '{}');
    expect(await s.list('')).toEqual(['audio', 'project.mvplan.json', 'storyboards']);
    expect(await s.list('storyboards')).toEqual(['a.md', 'sub']);
    expect(await s.list('missing')).toEqual([]);
  });

  it('getFile exposes a lastModified that changes on every write', async () => {
    const s = new MemoryStorage();
    await s.writeText('a.md', 'x');
    const t1 = (await s.getFile('a.md')).lastModified;
    await s.writeText('a.md', 'y');
    const t2 = (await s.getFile('a.md')).lastModified;
    expect(t2).toBeGreaterThan(t1);
  });

  // spectra-scenario: storyboard-tracks / Name collision on import
  it('copyIn uses the first free file name', async () => {
    const s = new MemoryStorage();
    await s.writeText('storyboards/intro.md', 'a');
    await s.writeText('storyboards/intro-2.md', 'b');
    const rel = await s.copyIn(new File(['新內容'], 'intro.md'), 'storyboards');
    expect(rel).toBe('storyboards/intro-3.md');
    expect(await s.readText(rel)).toBe('新內容');
    expect(await s.readText('storyboards/intro.md')).toBe('a');
  });

  it('copyIn creates the destination folder', async () => {
    const s = new MemoryStorage();
    expect(await s.copyIn(new File(['x'], 'song.mp3'), 'audio')).toBe('audio/song.mp3');
    expect(await s.exists('audio')).toBe(true);
  });
});

describe('writeBlob', () => {
  it('creates the folder and overwrites the same name', async () => {
    const s = new MemoryStorage();
    await s.writeBlob('exports/a.png', new Blob(['one']));
    expect(await s.exists('exports')).toBe(true);
    await s.writeBlob('exports/a.png', new Blob(['two']));
    expect(await s.readText('exports/a.png')).toBe('two');
    expect(await s.list('exports')).toEqual(['a.png']);
  });
});
