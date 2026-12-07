import { describe, it, expect } from 'vitest';
import { buildFlowchart, nodeInfoFromText } from './model';
import { renderFlowchartSvg } from './svg';
import type { Project } from '../model/project';
import { DEFAULT_SETTINGS } from '../model/settings';

const project = (clips: Project['clips']): Project => ({
  version: 1, title: 't', audio: null, settings: { ...DEFAULT_SETTINGS },
  tracks: [{ id: 't1', name: '分鏡 <1> & 很長很長很長的軌道名稱' }, { id: 't2', name: '分鏡 2' }], clips,
});
const clips = [
  { id: 'b', trackId: 't2', mdPath: 'b.md', start: 5, end: 9 },
  { id: 'a', trackId: 't1', mdPath: 'a.md', start: 0, end: 4 },
];
const model = () => buildFlowchart(project(clips), {
  a: nodeInfoFromText('## 特效\n推 & 拉 <快>\u000b', 'a.md'),
  b: nodeInfoFromText(null, 'b.md'),
});
const parse = (svg: string) => new DOMParser().parseFromString(svg, 'image/svg+xml');

describe('flowchart svg', () => {
  it('is a standalone document with one node per clip, left to right', () => {
    const { svg, width, height } = renderFlowchartSvg(model());
    const doc = parse(svg);
    expect(doc.querySelector('parsererror')).toBeNull();
    const root = doc.documentElement;
    expect(root.getAttribute('xmlns')).toBe('http://www.w3.org/2000/svg');
    expect([root.getAttribute('width'), root.getAttribute('height'), root.getAttribute('viewBox')])
      .toEqual([String(width), String(height), `0 0 ${width} ${height}`]);
    const nodes = [...doc.querySelectorAll('[data-clip-id]')];
    expect(nodes.map((n) => n.getAttribute('data-clip-id'))).toEqual(['a', 'b']);
    const x = nodes.map((n) => Number(n.querySelector('rect')!.getAttribute('x')));
    expect(x[1]).toBeGreaterThan(x[0]);
    expect([...nodes[0].querySelectorAll('text')].map((t) => t.textContent)).toEqual(model().lanes[0].nodes[0].lines.map((l) => l.replace('\u000b', '')));
    expect(nodes[1].getAttribute('data-missing')).toBe('true');
    expect(nodes[1].querySelector('rect')!.getAttribute('stroke-dasharray')).toBeTruthy();
    expect(doc.documentElement.textContent).toContain('很長很長很長的軌道名稱');
  });

  it('references nothing outside itself', () => {
    const { svg } = renderFlowchartSvg(model());
    const body = svg.replace('xmlns="http://www.w3.org/2000/svg"', '');
    for (const bad of ['href', 'url(', 'http', 'foreignObject']) expect(body).not.toContain(bad);
  });

  it('says so when there are no clips', () => {
    expect(renderFlowchartSvg(buildFlowchart(project([]), {})).svg).toContain('（尚無分鏡）');
  });

  // spectra-scenario: flowchart-export / Same input gives the same SVG
  it('is deterministic', () => {
    expect(renderFlowchartSvg(model()).svg).toBe(renderFlowchartSvg(model()).svg);
  });
});
