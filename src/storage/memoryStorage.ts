import { uniqueFileName } from '../md/naming';
import { NotFoundError, cleanPath, splitPath, type ProjectStorage } from './storage';

interface Entry {
  data: Uint8Array;
  lastModified: number;
}

/** In-memory ProjectStorage used by tests. */
export class MemoryStorage implements ProjectStorage {
  private files = new Map<string, Entry>();
  private dirs = new Set<string>();
  private tick = 1_000_000;

  private touch(path: string, data: Uint8Array) {
    this.files.set(path, { data, lastModified: ++this.tick });
    const segs = splitPath(path);
    for (let i = 1; i < segs.length; i++) this.dirs.add(segs.slice(0, i).join('/'));
  }

  /** Paths of every stored file. */
  filePaths(): string[] {
    return [...this.files.keys()].sort();
  }

  async readText(path: string): Promise<string> {
    const e = this.files.get(cleanPath(path));
    if (!e) throw new NotFoundError(path);
    return new TextDecoder().decode(e.data);
  }

  async writeText(path: string, text: string): Promise<void> {
    this.touch(cleanPath(path), new TextEncoder().encode(text));
  }

  async writeBlob(path: string, data: Blob): Promise<void> {
    this.touch(cleanPath(path), new Uint8Array(await data.arrayBuffer()));
  }

  async getFile(path: string): Promise<File> {
    const p = cleanPath(path);
    const e = this.files.get(p);
    if (!e) throw new NotFoundError(path);
    const name = p.split('/').pop()!;
    return new File([e.data as BlobPart], name, { lastModified: e.lastModified });
  }

  async exists(path: string): Promise<boolean> {
    const p = cleanPath(path);
    return this.files.has(p) || this.dirs.has(p);
  }

  async list(dir: string): Promise<string[]> {
    const base = cleanPath(dir);
    const prefix = base === '' ? '' : base + '/';
    const names = new Set<string>();
    for (const p of [...this.files.keys(), ...this.dirs]) {
      if (p.startsWith(prefix) && p.length > prefix.length) names.add(p.slice(prefix.length).split('/')[0]);
    }
    return [...names].sort();
  }

  async isEmpty(): Promise<boolean> {
    return this.files.size === 0 && this.dirs.size === 0;
  }

  async mkdir(path: string): Promise<void> {
    const segs = splitPath(path);
    for (let i = 1; i <= segs.length; i++) this.dirs.add(segs.slice(0, i).join('/'));
  }

  async copyIn(file: File, dir: string): Promise<string> {
    const d = cleanPath(dir);
    await this.mkdir(d);
    const name = uniqueFileName(file.name, await this.list(d));
    const rel = d === '' ? name : `${d}/${name}`;
    this.touch(rel, new Uint8Array(await file.arrayBuffer()));
    return rel;
  }
}
