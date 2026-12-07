import { parseMd } from '../md/frontmatter';
import { clipLabel } from '../md/label';
import { scriptOrder } from '../model/order';
import type { Clip, Project } from '../model/project';
import { splitSections, type Section } from '../script/sections';
import { formatTime } from '../ui/timeFormat';

export interface NodeSummary {
  scene: string | null;
  effect: string | null;
  transition: string | null;
}

export interface NodeInfo {
  label: string;
  missing: boolean;
  summary: NodeSummary;
}

const NO_SUMMARY: NodeSummary = { scene: null, effect: null, transition: null };
const SUMMARY_HEADINGS: Array<[keyof NodeSummary, string]> = [['scene', '場景'], ['effect', '特效'], ['transition', '轉場']];
const MAX_CHARS = 16;

function firstLine(sections: Section[], heading: string): string | null {
  const text = sections.find((s) => s.heading === heading)?.text ?? '';
  for (const line of text.split('\n')) {
    const cleaned = line.trim().replace(/^(?:[-*+]|\d+\.)\s+/, '');
    if (cleaned !== '') return cleaned;
  }
  return null;
}

/** `text` is null when the storyboard file is missing. */
export function nodeInfoFromText(text: string | null, fileName: string): NodeInfo {
  if (text === null) return { label: fileName.replace(/\.md$/i, ''), missing: true, summary: { ...NO_SUMMARY } };
  const parsed = parseMd(text);
  const sections = splitSections(parsed.body);
  const summary = { ...NO_SUMMARY };
  for (const [key, heading] of SUMMARY_HEADINGS) summary[key] = firstLine(sections, heading);
  return { label: clipLabel(parsed, fileName), missing: false, summary };
}

function cut(text: string): string {
  const chars = [...text];
  return chars.length > MAX_CHARS ? `${chars.slice(0, MAX_CHARS).join('')}…` : text;
}

export function nodeLines(clip: { start: number; end: number }, info: NodeInfo): string[] {
  const head = [cut(info.label), `${formatTime(clip.start)}–${formatTime(clip.end)}`];
  if (info.missing) return [...head, '檔案遺失'];
  const summaries = SUMMARY_HEADINGS.flatMap(([key, heading]) => {
    const value = info.summary[key];
    return value === null ? [] : [`${heading}：${cut(value)}`];
  });
  return [...head, ...summaries];
}

/** Node lines of a clip, with the file name standing in until its file has been read. */
export function clipNodeLines(clip: Clip, info: NodeInfo | undefined): string[] {
  return nodeLines(clip, info ?? { label: clip.mdPath.split('/').pop()!.replace(/\.md$/i, ''), missing: false, summary: NO_SUMMARY });
}

export interface FlowNode {
  clipId: string;
  /** Script order number, from 1. */
  index: number;
  column: number;
  lane: number;
  lines: string[];
  missing: boolean;
}

export interface FlowchartModel {
  lanes: Array<{ trackId: string; name: string; nodes: FlowNode[] }>;
  /** Pairs of node indexes. */
  edges: Array<[number, number]>;
}

/** One lane per track, one column per clip in script order, arrows between neighbours of a lane. */
export function buildFlowchart(project: Project, info: Record<string, NodeInfo | undefined>): FlowchartModel {
  const lanes: FlowchartModel['lanes'] = project.tracks.map((t) => ({ trackId: t.id, name: t.name, nodes: [] }));
  const edges: FlowchartModel['edges'] = [];
  scriptOrder(project).forEach((clip, i) => {
    const lane = lanes.findIndex((l) => l.trackId === clip.trackId);
    if (lane < 0) return;
    const own = info[clip.id];
    const node = { clipId: clip.id, index: i + 1, column: i + 1, lane: lane + 1, lines: clipNodeLines(clip, own), missing: own?.missing ?? false };
    const previous = lanes[lane].nodes.at(-1);
    if (previous) edges.push([previous.index, node.index]);
    lanes[lane].nodes.push(node);
  });
  return { lanes, edges };
}
