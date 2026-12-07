import type { FlowchartModel } from './model';

// `#` starts a Mermaid entity code, so it goes first, before the codes added below.
const escape = (text: string) => text.replace(/#/g, '#35;').replace(/"/g, '#quot;').replace(/</g, '#lt;').replace(/>/g, '#gt;');

export function renderMermaid(model: FlowchartModel): string {
  const out = ['%% 此檔由 MV Planner 自動產生，請勿直接修改：會在下次存檔或匯出時覆寫。', 'flowchart LR'];
  model.lanes.forEach((lane, i) => {
    out.push(`  subgraph lane${i + 1}["${escape(lane.name)}"]`);
    if (lane.nodes.length === 0) out.push(`    lane${i + 1}_empty["（尚無分鏡）"]`);
    for (const n of lane.nodes) out.push(`    n${n.index}["${n.lines.map(escape).join('<br/>')}"]`);
    const own = new Set(lane.nodes.map((n) => n.index));
    for (const [from, to] of model.edges) if (own.has(from)) out.push(`    n${from} --> n${to}`);
    out.push('  end');
  });
  const missing = model.lanes.flatMap((l) => l.nodes.filter((n) => n.missing)).sort((a, b) => a.index - b.index);
  if (missing.length) {
    out.push('  classDef missing stroke-dasharray: 5 5', ...missing.map((n) => `  class n${n.index} missing`));
  }
  return out.join('\n') + '\n';
}
