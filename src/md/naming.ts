export function nextStoryboardId(existingFileNames: string[]): string {
  const set = new Set(existingFileNames);
  for (let n = 1; ; n++) {
    const id = `S${String(n).padStart(2, '0')}`;
    if (!set.has(`${id}.md`)) return id;
  }
}

export function uniqueFileName(fileName: string, existing: string[]): string {
  const set = new Set(existing);
  if (!set.has(fileName)) return fileName;
  const dot = fileName.lastIndexOf('.');
  const base = dot > 0 ? fileName.slice(0, dot) : fileName;
  const ext = dot > 0 ? fileName.slice(dot) : '';
  for (let n = 2; ; n++) {
    const candidate = `${base}-${n}${ext}`;
    if (!set.has(candidate)) return candidate;
  }
}
