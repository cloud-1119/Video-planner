// Fails when the built HTML refers to another file, so MV-Planner.html keeps working from file://.
import { readFileSync } from 'node:fs';

export function findExternalRefs(html) {
  const problems = [];
  if (/<script\b[^>]*\bsrc\s*=/i.test(html)) problems.push('<script src=…>');
  if (/<link\b[^>]*\bhref\s*=/i.test(html)) problems.push('<link href=…>');
  // url() and @import only matter inside CSS; script text may legitimately contain such strings
  const css = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join('\n');
  for (const m of css.matchAll(/url\(\s*(["']?)(?!data:)([^)"']+)\1\s*\)/gi)) problems.push(`url(${m[2]})`);
  if (/@import\b/i.test(css)) problems.push('@import');
  return problems;
}

const file = process.argv[2];
if (file) {
  const problems = findExternalRefs(readFileSync(file, 'utf8'));
  if (problems.length) {
    console.error(`${file} 不是自足的單一檔案，含有外部參照：\n  ` + problems.join('\n  '));
    process.exit(1);
  }
  console.log(`${file} 檢查通過：沒有外部檔案參照`);
}
