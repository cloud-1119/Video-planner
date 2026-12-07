import { round3 } from '../model/round';
import type { ProjectSettings } from '../model/settings';
import type { AppStore } from './store';

/** The same trimming and rounding the dialog applies, so an untouched confirm compares equal. */
const normalize = (s: ProjectSettings): ProjectSettings => ({
  ...s,
  style: s.style.trim(),
  bpm: s.bpm === null ? null : round3(s.bpm),
  firstBeat: round3(s.firstBeat),
});

/** Applies new settings; returns false (and keeps the saved state) when nothing differs. */
export function applySettings(store: AppStore, next: ProjectSettings): boolean {
  const current = store.state.project.settings;
  const changed = (Object.keys(next) as Array<keyof ProjectSettings>).some((k) => normalize(current)[k] !== next[k]);
  if (changed) store.mutateProject((p) => (p.settings = { ...next }));
  return changed;
}
