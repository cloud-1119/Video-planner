export interface Section {
  heading: string | null;
  level: number;
  path: string[];
  text: string;
}

const FENCE = /^ {0,3}(`{3,}|~{3,})/;
const HEADING = /^(#{1,6}) +(.*?)(?: +#+)? *$/;

/** Splits a Markdown body at ATX headings, dropping HTML comments that are outside fenced code. */
export function splitSections(body: string): Section[] {
  const sections: Section[] = [];
  const stack: Array<{ level: number; heading: string }> = [];
  let current = { heading: null as string | null, level: 0, path: [] as string[] };
  let lines: string[] = [];
  let fence: string | null = null;
  let inComment = false;

  const flush = () => {
    const text = lines.join('\n').trim();
    if (current.heading !== null || text !== '') sections.push({ ...current, text });
    lines = [];
  };

  const source = body.split(/\r?\n/);

  // `<!--` opens a comment only outside inline code and when a `-->` follows somewhere.
  const stripComments = (line: string, index: number): string => {
    let out = '';
    let i = 0;
    while (i < line.length) {
      if (inComment) {
        const end = line.indexOf('-->', i);
        if (end < 0) break;
        i = end + 3;
        inComment = false;
        continue;
      }
      const token = /(`+)[\s\S]*?\1|<!--/g;
      token.lastIndex = i;
      let m = token.exec(line);
      while (m && m[0] !== '<!--') m = token.exec(line);
      const closes = m && (line.includes('-->', m.index + 4) || source.slice(index + 1).some((l) => l.includes('-->')));
      if (!m || !closes) return out + line.slice(i);
      out += line.slice(i, m.index);
      i = m.index + 4;
      inComment = true;
    }
    return out;
  };

  for (const [index, raw] of source.entries()) {
    if (fence) {
      lines.push(raw);
      const close = FENCE.exec(raw);
      if (close && close[1][0] === fence[0] && close[1].length >= fence.length && raw.trim() === close[1]) fence = null;
      continue;
    }
    const line = stripComments(raw, index);
    const open = FENCE.exec(line);
    if (open) {
      fence = open[1];
      lines.push(line);
      continue;
    }
    const m = HEADING.exec(line);
    if (!m) {
      lines.push(line);
      continue;
    }
    flush();
    const level = m[1].length;
    while (stack.length && stack[stack.length - 1].level >= level) stack.pop();
    stack.push({ level, heading: m[2] });
    current = { heading: m[2], level, path: stack.map((s) => s.heading) };
  }
  if (fence) lines.push(fence); // keep an unterminated block from swallowing what follows in script.md
  flush();
  return sections;
}
