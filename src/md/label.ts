import type { ParsedMd } from './frontmatter';

const nonEmptyString = (v: unknown): string | null =>
  typeof v === 'string' && v.trim() !== '' ? v.trim() : null;

export function clipLabel(parsed: ParsedMd, fileName: string): string {
  const title = nonEmptyString(parsed.data?.title);
  let base = title;
  if (!base) {
    for (const line of parsed.body.split(/\r?\n/)) {
      const m = /^#{1,6}\s+(.+?)\s*#*\s*$/.exec(line);
      if (m) {
        base = m[1];
        break;
      }
    }
  }
  if (!base) base = fileName.replace(/\.md$/i, '');
  const id = nonEmptyString(parsed.data?.id);
  return id ? `${id} ${base}` : base;
}
