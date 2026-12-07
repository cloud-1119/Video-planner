import { round3 } from './round';

export interface ProjectSettings {
  fps: number;
  width: number;
  height: number;
  bpm: number | null;
  beatsPerBar: number;
  firstBeat: number;
  style: string;
}

export const DEFAULT_SETTINGS: Readonly<ProjectSettings> = Object.freeze({
  fps: 30, width: 1920, height: 1080, bpm: null, beatsPerBar: 4, firstBeat: 0, style: '',
});

const int = (min: number, max: number) => (v: unknown) => Number.isInteger(v) && (v as number) >= min && (v as number) <= max;
const num = (min: number, max: number) => (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;

/** One range check per settings key, shared by the project file reader and the settings dialog. */
export const SETTING_CHECKS: Record<keyof ProjectSettings, (v: unknown) => boolean> = {
  fps: int(1, 240),
  width: int(16, 8192),
  height: int(16, 8192),
  bpm: (v) => v === null || num(20, 400)(v),
  beatsPerBar: int(1, 16),
  firstBeat: num(0, Number.MAX_VALUE),
  style: (v) => typeof v === 'string',
};

export type ReadSettingsResult = { ok: true; settings: ProjectSettings } | { ok: false; field: string };

/** Missing object or keys take the default; a present but invalid value is an error. */
export function readSettings(raw: unknown): ReadSettingsResult {
  if (raw === undefined) return { ok: true, settings: { ...DEFAULT_SETTINGS } };
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return { ok: false, field: 'settings' };
  const settings: Record<string, unknown> = { ...DEFAULT_SETTINGS };
  for (const [key, check] of Object.entries(SETTING_CHECKS)) {
    if (!Object.hasOwn(raw, key)) continue;
    const value = (raw as Record<string, unknown>)[key];
    if (!check(value)) return { ok: false, field: `settings.${key}` };
    settings[key] = value;
  }
  return { ok: true, settings: settings as unknown as ProjectSettings };
}

export type SettingsForm = Record<keyof ProjectSettings, string>;

const FORM_ERRORS: Record<Exclude<keyof ProjectSettings, 'style'>, string> = {
  fps: 'fps 必須是 1–240 的整數',
  width: '寬度必須是 16–8192 的整數',
  height: '高度必須是 16–8192 的整數',
  bpm: 'BPM 必須是 20–400 的數字，或留空',
  beatsPerBar: '每小節拍數必須是 1–16 的整數',
  firstBeat: '第一拍時間必須是 0 以上的秒數',
};

export function toSettingsForm(s: ProjectSettings): SettingsForm {
  return {
    fps: String(s.fps),
    width: String(s.width),
    height: String(s.height),
    bpm: s.bpm === null ? '' : String(s.bpm),
    beatsPerBar: String(s.beatsPerBar),
    firstBeat: String(s.firstBeat),
    style: s.style,
  };
}

export type SettingsFormResult =
  | { ok: true; settings: ProjectSettings }
  | { ok: false; errors: Partial<Record<keyof ProjectSettings, string>> };

export function validateSettingsForm(form: SettingsForm): SettingsFormResult {
  const errors: Partial<Record<keyof ProjectSettings, string>> = {};
  const values: Record<string, unknown> = { style: form.style.trim() };
  for (const key of Object.keys(FORM_ERRORS) as Array<keyof typeof FORM_ERRORS>) {
    const text = form[key].trim();
    // Number('') is 0, so an empty field must not reach Number().
    const value = text === '' ? (key === 'bpm' ? null : NaN) : Number(text);
    if (!SETTING_CHECKS[key](value)) errors[key] = FORM_ERRORS[key];
    else values[key] = (key === 'bpm' || key === 'firstBeat') && value !== null ? round3(value as number) : value;
  }
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, settings: values as unknown as ProjectSettings };
}
