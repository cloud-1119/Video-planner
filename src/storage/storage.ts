export class NotFoundError extends Error {
  constructor(path: string) {
    super(`找不到檔案：${path}`);
    this.name = 'NotFoundError';
  }
}

/** All paths are relative to the project folder and use `/` as separator. */
export interface ProjectStorage {
  readText(path: string): Promise<string>;
  writeText(path: string, text: string): Promise<void>;
  /** Writes binary content, creating folders and replacing a file of the same name. */
  writeBlob(path: string, data: Blob): Promise<void>;
  /** Throws NotFoundError when the file does not exist. */
  getFile(path: string): Promise<File>;
  exists(path: string): Promise<boolean>;
  /** Names of the direct children (files and folders) of `dir`; `''` is the root. */
  list(dir: string): Promise<string[]>;
  isEmpty(): Promise<boolean>;
  mkdir(path: string): Promise<void>;
  /** Copies `file` into `dir` using the first free name; returns the relative path written. */
  copyIn(file: File, dir: string): Promise<string>;
}

export function cleanPath(path: string): string {
  return path.replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
}

export function splitPath(path: string): string[] {
  const p = cleanPath(path);
  return p === '' ? [] : p.split('/');
}
