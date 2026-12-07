import { round3 } from './round';
import { readSettings, type ProjectSettings } from './settings';

export interface Track {
  id: string;
  name: string;
}

export interface Clip {
  id: string;
  trackId: string;
  mdPath: string;
  start: number;
  end: number;
}

export interface ProjectAudio {
  path: string;
  duration: number;
}

export interface Project {
  version: 1;
  title: string;
  audio: ProjectAudio | null;
  settings: ProjectSettings;
  tracks: Track[];
  clips: Clip[];
}

export const PROJECT_FILE = 'project.mvplan.json';

export type ParseResult = { ok: true; project: Project } | { ok: false; error: string };

export { round3 };

export function normalizePath(p: string): string {
  return p.replace(/\\/g, '/');
}

export function serializeProject(p: Project): string {
  const out = {
    version: p.version,
    title: p.title,
    audio: p.audio ? { path: normalizePath(p.audio.path), duration: round3(p.audio.duration) } : null,
    settings: {
      fps: p.settings.fps,
      width: p.settings.width,
      height: p.settings.height,
      bpm: p.settings.bpm === null ? null : round3(p.settings.bpm),
      beatsPerBar: p.settings.beatsPerBar,
      firstBeat: round3(p.settings.firstBeat),
      style: p.settings.style,
    },
    tracks: p.tracks.map((t) => ({ id: t.id, name: t.name })),
    clips: p.clips.map((c) => ({
      id: c.id,
      trackId: c.trackId,
      mdPath: normalizePath(c.mdPath),
      start: round3(c.start),
      end: round3(c.end),
    })),
  };
  return JSON.stringify(out, null, 2);
}

const invalid = (field: string): ParseResult => ({ ok: false, error: `專案檔欄位無效：${field}` });
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

export function parseProject(text: string | null): ParseResult {
  if (text === null) return { ok: false, error: '找不到 project.mvplan.json' };
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: '專案檔不是有效的 JSON' };
  }
  if (!isObj(raw)) return invalid('根物件');
  if (raw.version !== 1) {
    if (isNum(raw.version) || typeof raw.version === 'string') {
      return { ok: false, error: `不支援的專案版本：${String(raw.version)}` };
    }
    return invalid('version');
  }
  if (typeof raw.title !== 'string') return invalid('title');

  let audio: ProjectAudio | null = null;
  if (raw.audio !== null) {
    if (!isObj(raw.audio) || typeof raw.audio.path !== 'string' || !isNum(raw.audio.duration)) return invalid('audio');
    audio = { path: normalizePath(raw.audio.path), duration: raw.audio.duration };
  }

  const settings = readSettings(raw.settings);
  if (!settings.ok) return invalid(settings.field);

  if (!Array.isArray(raw.tracks)) return invalid('tracks');
  const tracks: Track[] = [];
  for (const t of raw.tracks) {
    if (!isObj(t) || typeof t.id !== 'string' || typeof t.name !== 'string') return invalid('tracks');
    tracks.push({ id: t.id, name: t.name });
  }
  const trackIds = new Set(tracks.map((t) => t.id));

  if (!Array.isArray(raw.clips)) return invalid('clips');
  const clips: Clip[] = [];
  for (const c of raw.clips) {
    if (
      !isObj(c) || typeof c.id !== 'string' || typeof c.trackId !== 'string' ||
      typeof c.mdPath !== 'string' || !isNum(c.start) || !isNum(c.end)
    ) {
      return invalid('clips');
    }
    if (c.start < 0 || c.end <= c.start) return { ok: false, error: `分鏡 ${c.id} 的時間區間無效` };
    if (!trackIds.has(c.trackId)) return { ok: false, error: `分鏡 ${c.id} 指向不存在的軌道` };
    clips.push({ id: c.id, trackId: c.trackId, mdPath: normalizePath(c.mdPath), start: c.start, end: c.end });
  }

  return { ok: true, project: { version: 1, title: raw.title, audio, settings: settings.settings, tracks, clips } };
}
