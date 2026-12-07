import type { FlowchartModel } from './model';

const NODE_W = 268;
const NODE_H = 104;
const COLUMN_W = 300;
const LANE_H = 128;
const PAD = 16;
const LINE_H = 18;
const FONT = "'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', sans-serif";
const C = { bg: '#0E1118', node: '#151A24', mint: '#10B981', neon: '#8B5CF6', text: '#F3F4F6', border: '#374151' };

// Control characters are not allowed in XML and would make the whole image unreadable.
const escape = (s: string) =>
  s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const text = (x: number, y: number, value: string, fill: string, size = 12, weight = 400) =>
  `<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" font-weight="${weight}">${escape(value)}</text>`;

/** The same drawing is shown on the flowchart tab and written to exports/. */
export function renderFlowchartSvg(model: FlowchartModel): { svg: string; width: number; height: number } {
  const headW = Math.max(120, ...model.lanes.map((l) => [...l.name].length * 13 + PAD * 2));
  const columns = model.lanes.reduce((n, l) => n + l.nodes.length, 0);
  const width = headW + Math.max(1, columns) * COLUMN_W;
  const height = Math.max(1, model.lanes.length) * LANE_H;
  const nodeX = (column: number) => headW + (column - 1) * COLUMN_W + PAD;
  const nodeY = (lane: number) => (lane - 1) * LANE_H + (LANE_H - NODE_H) / 2;
  const nodes = new Map(model.lanes.flatMap((l) => l.nodes.map((n) => [n.index, n])));

  const out = [`<rect width="${width}" height="${height}" fill="${C.bg}"/>`];
  model.lanes.forEach((lane, i) => {
    out.push(
      `<line x1="0" y1="${(i + 1) * LANE_H - 0.5}" x2="${width}" y2="${(i + 1) * LANE_H - 0.5}" stroke="${C.border}"/>`,
      text(PAD, i * LANE_H + LANE_H / 2 + 4, lane.name, C.text, 13, 700),
    );
  });
  out.push(`<line x1="${headW - 0.5}" y1="0" x2="${headW - 0.5}" y2="${height}" stroke="${C.border}"/>`);
  for (const [from, to] of model.edges) {
    const a = nodes.get(from)!;
    const b = nodes.get(to)!;
    const y = nodeY(a.lane) + NODE_H / 2;
    const end = nodeX(b.column);
    out.push(
      `<line x1="${nodeX(a.column) + NODE_W}" y1="${y}" x2="${end - 8}" y2="${y}" stroke="${C.mint}" stroke-width="2"/>`,
      `<path d="M ${end} ${y} l -9 -5 v 10 z" fill="${C.mint}"/>`,
    );
  }
  for (const n of nodes.values()) {
    const x = nodeX(n.column);
    const y = nodeY(n.lane);
    const cut = 12;
    const frame = n.missing
      ? `stroke="${C.neon}" stroke-dasharray="6 4"`
      : `stroke="${C.mint}"`;
    out.push(
      `<g data-clip-id="${escape(n.clipId)}"${n.missing ? ' data-missing="true"' : ''}>`,
      `<rect x="${x}" y="${y}" width="${NODE_W}" height="${NODE_H}" fill="${C.node}" ${frame} stroke-width="1.5"/>`,
      `<path d="M ${x + NODE_W - cut} ${y} h ${cut} v ${cut} z" fill="${n.missing ? C.neon : C.mint}"/>`,
      ...n.lines.map((line, i) => text(x + 10, y + 20 + i * LINE_H, line, i === 0 ? (n.missing ? C.neon : C.mint) : C.text, 12, i === 0 ? 700 : 400)),
      '</g>',
    );
  }
  if (columns === 0) out.push(text(headW + PAD, LANE_H / 2 + 4, '（尚無分鏡）', C.text, 13));

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="${FONT}">\n${out.join('\n')}\n</svg>\n`;
  return { svg, width, height };
}
