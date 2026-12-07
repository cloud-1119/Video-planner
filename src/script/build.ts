import { parseMd } from '../md/frontmatter';
import { clipLabel } from '../md/label';
import type { Project, ProjectAudio, Track } from '../model/project';
import { round3 } from '../model/round';
import type { ProjectSettings } from '../model/settings';
import { drawnLength } from '../timeline/ops';
import { formatTime } from '../ui/timeFormat';
import { splitSections, type Section } from './sections';
import { barBeatAt, frameAt } from './timing';

export interface ScriptClip {
  index: number;
  id: string;
  trackId: string;
  track: string;
  mdPath: string;
  label: string;
  missing: boolean;
  start: number;
  end: number;
  duration: number;
  startTime: string;
  endTime: string;
  startFrame: number;
  endFrame: number;
  startBarBeat: string | null;
  endBarBeat: string | null;
  frontmatter: Record<string, unknown> | null;
  body: string | null;
  sections: Section[];
}

export interface ScriptData {
  format: 'mv-planner-script';
  formatVersion: 1;
  title: string;
  audio: ProjectAudio | null;
  settings: ProjectSettings;
  length: number;
  tracks: Track[];
  clips: ScriptClip[];
}

/** `files` maps each mdPath to its text; null or absent means the file is missing. */
export function buildScript(project: Project, files: Record<string, string | null>): ScriptData {
  const s = project.settings;
  const settings: ProjectSettings = {
    fps: s.fps,
    width: s.width,
    height: s.height,
    bpm: s.bpm === null ? null : round3(s.bpm),
    beatsPerBar: s.beatsPerBar,
    firstBeat: round3(s.firstBeat),
    style: s.style,
  };
  const trackOrder = new Map(project.tracks.map((t, i) => [t.id, i]));
  const order = (id: string) => trackOrder.get(id) ?? 0;
  const sorted = [...project.clips].sort((a, b) => round3(a.start) - round3(b.start) || order(a.trackId) - order(b.trackId));

  const clips = sorted.map((c, i): ScriptClip => {
    const start = round3(c.start);
    const end = round3(c.end);
    const fileName = c.mdPath.split('/').pop() ?? c.mdPath;
    const text = files[c.mdPath] ?? null;
    const parsed = text === null ? null : parseMd(text);
    return {
      index: i + 1,
      id: c.id,
      trackId: c.trackId,
      track: project.tracks[order(c.trackId)]?.name ?? '',
      mdPath: c.mdPath,
      label: parsed ? clipLabel(parsed, fileName) : fileName.replace(/\.md$/i, ''),
      missing: parsed === null,
      start,
      end,
      duration: round3(end - start),
      startTime: formatTime(start),
      endTime: formatTime(end),
      startFrame: frameAt(start, settings.fps),
      endFrame: frameAt(end, settings.fps),
      startBarBeat: barBeatAt(start, settings),
      endBarBeat: barBeatAt(end, settings),
      frontmatter: parsed?.data ?? null,
      body: parsed?.body ?? null,
      sections: parsed ? splitSections(parsed.body) : [],
    };
  });

  const audio = project.audio ? { path: project.audio.path, duration: round3(project.audio.duration) } : null;
  return {
    format: 'mv-planner-script',
    formatVersion: 1,
    title: project.title,
    audio,
    settings,
    length: round3(drawnLength(audio?.duration ?? null, project.clips)),
    tracks: project.tracks.map((t) => ({ id: t.id, name: t.name })),
    clips,
  };
}

export function renderScriptJson(data: ScriptData): string {
  return JSON.stringify(data, null, 2) + '\n';
}

const HEADER = '<!-- 此檔由 MV Planner 自動產生，請勿直接修改：分鏡內容請編輯 storyboards/ 內的 .md 檔，此檔會在下次存檔或匯出時覆寫。 -->';
const NO_CLIPS = '（尚無分鏡）';

const isEmptyValue = (v: unknown) =>
  v === null || v === undefined || v === '' || (typeof v === 'object' && Object.keys(v).length === 0);
const plain = (v: unknown) => (typeof v === 'string' ? v : JSON.stringify(v));
const valueText = (v: unknown) => (Array.isArray(v) ? v.map(plain).join('、') : plain(v)).trim().replace(/\n/g, '\n  ');
const range = (a: string | null, b: string | null) => `${a ?? '—'} – ${b ?? '—'}`;
const cell = (v: string) => v.replace(/\|/g, '\\|');

function sectionBlocks(sections: Section[]): string[] {
  const out: string[] = [];
  sections.forEach((s, i) => {
    let used = s.text !== '';
    for (let j = i + 1; !used && j < sections.length && sections[j].level > s.level; j++) used = sections[j].text !== '';
    if (!used) return;
    if (s.heading !== null) out.push(`${'#'.repeat(Math.min(s.level + 3, 6))} ${s.heading}`);
    if (s.text !== '') out.push(s.text);
  });
  return out;
}

function clipBlocks(c: ScriptClip, tempo: boolean): string[] {
  const info = [
    `- 時間：${c.startTime} – ${c.endTime}（${c.duration.toFixed(3)} 秒）`,
    `- 影格：${c.startFrame}–${c.endFrame}`,
    ...(tempo ? [`- 小節.拍：${range(c.startBarBeat, c.endBarBeat)}`] : []),
    `- 軌道：${c.track}`,
    `- 檔案：${c.mdPath}`,
    ...Object.entries(c.frontmatter ?? {})
      .filter(([k, v]) => k !== 'id' && k !== 'title' && !isEmptyValue(v))
      .map(([k, v]) => `- ${k}：${valueText(v)}`),
  ];
  const content = sectionBlocks(c.sections);
  const body = c.missing ? [`> 檔案遺失：${c.mdPath}`] : content.length ? content : ['（尚未填寫內容）'];
  return [`### ${c.index}. ${c.label}`, info.join('\n'), ...body];
}

export function renderScriptMd(data: ScriptData): string {
  const s = data.settings;
  const tempo = s.bpm !== null;
  const audio = data.audio ? `${data.audio.path}（${formatTime(data.audio.duration)}）` : '無';
  const beat = tempo ? `${s.bpm} BPM，每小節 ${s.beatsPerBar} 拍，第一拍 ${formatTime(s.firstBeat)}` : '未設定';
  const head = ['#', '時間', '影格', ...(tempo ? ['小節.拍'] : []), '軌道', '分鏡'];
  const row = (cells: string[]) => `| ${cells.join(' | ')} |`;
  const table = [
    row(head),
    row(head.map(() => '---')),
    ...data.clips.map((c) =>
      row([
        String(c.index),
        `${c.startTime} – ${c.endTime}`,
        `${c.startFrame}–${c.endFrame}`,
        ...(tempo ? [range(c.startBarBeat, c.endBarBeat)] : []),
        cell(c.track),
        cell(c.label),
      ]),
    ),
  ].join('\n');

  const blocks = [
    `${HEADER}\n# ${data.title} — AI 時序腳本`,
    '## 專案設定',
    [
      `- 音訊：${audio}`,
      `- 畫面：${s.width}×${s.height}，${s.fps} fps`,
      `- 節拍：${beat}`,
      `- 分鏡：${data.clips.length} 個（軌道：${data.tracks.map((t) => t.name).join('、')}）`,
    ].join('\n'),
    ...(s.style.trim() ? ['## 全域風格', s.style.trim()] : []),
    '## 時間軸總覽',
    data.clips.length ? table : NO_CLIPS,
    '## 分鏡內容',
    ...(data.clips.length ? data.clips.flatMap((c) => clipBlocks(c, tempo)) : [NO_CLIPS]),
  ];
  return blocks.join('\n\n') + '\n';
}
