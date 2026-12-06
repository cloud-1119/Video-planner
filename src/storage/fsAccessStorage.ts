import { uniqueFileName } from '../md/naming';
import { NotFoundError, cleanPath, splitPath, type ProjectStorage } from './storage';

const isNotFound = (e: unknown) =>
  e instanceof DOMException && (e.name === 'NotFoundError' || e.name === 'TypeMismatchError');

/** ProjectStorage backed by a File System Access directory handle. */
export class FsAccessStorage implements ProjectStorage {
  constructor(public readonly root: FileSystemDirectoryHandle) {}

  private async dirHandle(path: string, create: boolean): Promise<FileSystemDirectoryHandle> {
    let h = this.root;
    for (const seg of splitPath(path)) h = await h.getDirectoryHandle(seg, { create });
    return h;
  }

  private async fileHandle(path: string, create: boolean): Promise<FileSystemFileHandle> {
    const segs = splitPath(path);
    const name = segs.pop();
    if (!name) throw new NotFoundError(path);
    const dir = await this.dirHandle(segs.join('/'), create);
    return dir.getFileHandle(name, { create });
  }

  async getFile(path: string): Promise<File> {
    try {
      return await (await this.fileHandle(path, false)).getFile();
    } catch (e) {
      if (isNotFound(e)) throw new NotFoundError(path);
      throw e;
    }
  }

  async readText(path: string): Promise<string> {
    return (await this.getFile(path)).text();
  }

  async writeText(path: string, text: string): Promise<void> {
    await this.writeBlob(path, new Blob([text], { type: 'text/plain' }));
  }

  private async writeBlob(path: string, data: Blob): Promise<void> {
    const handle = await this.fileHandle(path, true);
    const w = await handle.createWritable();
    try {
      await w.write(data);
    } finally {
      await w.close();
    }
  }

  async exists(path: string): Promise<boolean> {
    const segs = splitPath(path);
    if (segs.length === 0) return true;
    try {
      const parent = await this.dirHandle(segs.slice(0, -1).join('/'), false);
      const last = segs[segs.length - 1];
      try {
        await parent.getFileHandle(last);
        return true;
      } catch {
        await parent.getDirectoryHandle(last);
        return true;
      }
    } catch {
      return false;
    }
  }

  async list(dir: string): Promise<string[]> {
    let h: FileSystemDirectoryHandle;
    try {
      h = await this.dirHandle(dir, false);
    } catch (e) {
      if (isNotFound(e)) return [];
      throw e;
    }
    const names: string[] = [];
    for await (const [name] of h.entries()) names.push(name);
    return names.sort();
  }

  async isEmpty(): Promise<boolean> {
    return (await this.list('')).length === 0;
  }

  async mkdir(path: string): Promise<void> {
    await this.dirHandle(path, true);
  }

  async copyIn(file: File, dir: string): Promise<string> {
    const d = cleanPath(dir);
    await this.mkdir(d);
    const name = uniqueFileName(file.name, await this.list(d));
    const rel = d === '' ? name : `${d}/${name}`;
    await this.writeBlob(rel, file);
    return rel;
  }
}
