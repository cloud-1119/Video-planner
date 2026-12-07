import { Document, isMap, parseDocument } from 'yaml';

export interface ParsedMd {
  /** Parsed frontmatter mapping, or null when absent or invalid. */
  data: Record<string, unknown> | null;
  /** Markdown body; the whole file when there is no valid frontmatter. */
  body: string;
  frontmatterError: boolean;
  /** Original frontmatter block (including both --- lines), only when frontmatterError. */
  rawBlock?: string;
  /** Text after the invalid frontmatter block, only when frontmatterError. */
  rest?: string;
}

const FM_RE = /^---\r?\n(?:([\s\S]*?\r?\n)?)---(?:\r?\n|$)/;

export function parseMd(text: string): ParsedMd {
  const m = FM_RE.exec(text);
  if (!m) return { data: null, body: text, frontmatterError: false };
  const yamlText = m[1] ?? '';
  const rest = text.slice(m[0].length);
  const fail = (): ParsedMd => ({
    data: null, body: text, frontmatterError: true, rawBlock: m[0], rest,
  });
  const doc = parseDocument(yamlText);
  if (doc.errors.length > 0) return fail();
  let js: unknown;
  try {
    js = doc.toJS(); // throws on e.g. an unresolved alias such as `title: *x*`
  } catch {
    return fail();
  }
  if (js === null || js === undefined) return { data: {}, body: rest, frontmatterError: false };
  if (typeof js !== 'object' || Array.isArray(js)) return fail();
  return { data: js as Record<string, unknown>, body: rest, frontmatterError: false };
}

function rewrite(original: string, updates: Record<string, string>, body: string, skipEmptyNew: boolean): string {
  const m = FM_RE.exec(original);
  const parsed = parseMd(original);
  if (parsed.frontmatterError) return (parsed.rawBlock ?? '') + body;
  const doc = m ? parseDocument(m[1] ?? '') : new Document({});
  if (!isMap(doc.contents)) doc.contents = doc.createNode({});
  let changed = false;
  for (const [key, value] of Object.entries(updates)) {
    if (value === '' && skipEmptyNew && !doc.has(key)) continue;
    doc.set(key, doc.createNode(value));
    changed = true;
  }
  if (!m && !changed) return body;
  return `---\n${doc.toString()}---\n${body}`;
}

export function writeMd(original: string, edit: { title: string; body: string }): string {
  return rewrite(original, { title: edit.title }, edit.body, true);
}

export function setFrontmatterValue(text: string, key: string, value: string): string {
  return rewrite(text, { [key]: value }, parseMd(text).body, false);
}
