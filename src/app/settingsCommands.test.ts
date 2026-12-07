import { describe, it, expect } from 'vitest';
import { MemoryStorage } from '../storage/memoryStorage';
import { createProject, saveProject } from './projectCommands';
import { applySettings } from './settingsCommands';
import { validateSettingsForm, toSettingsForm } from '../model/settings';
import { PROJECT_FILE } from '../model/project';

async function setup() {
  const s = new MemoryStorage();
  const r = await createProject(s, 't');
  if (!r.ok) throw new Error(r.error);
  return { s, store: r.store };
}

describe('validateSettingsForm', () => {
  // spectra-scenario: project-settings / Field checks
  // spectra-scenario: project-settings / Field checks / settings input outcomes
  const cases: Array<[string, string, string | number | null, boolean]> = [
    ['fps', '0', 'fps 必須是 1–240 的整數', false],
    ['fps', '29.97', 'fps 必須是 1–240 的整數', false],
    ['fps', '60', 60, true],
    ['width', '1920.5', '寬度必須是 16–8192 的整數', false],
    ['height', '8', '高度必須是 16–8192 的整數', false],
    ['bpm', '', null, true],
    ['bpm', 'abc', 'BPM 必須是 20–400 的數字，或留空', false],
    ['bpm', '128.5', 128.5, true],
    ['beatsPerBar', '0', '每小節拍數必須是 1–16 的整數', false],
    ['firstBeat', '-1', '第一拍時間必須是 0 以上的秒數', false],
    ['firstBeat', '0.4567', 0.457, true],
  ];
  for (const [field, input, expected, ok] of cases) {
    it(`${field} = "${input}"`, async () => {
      const { store } = await setup();
      const r = validateSettingsForm({ ...toSettingsForm(store.state.project.settings), [field]: ` ${input} ` });
      expect(r.ok).toBe(ok);
      if (r.ok) expect(r.settings[field as 'fps']).toBe(expected);
      else expect(r.errors).toEqual({ [field]: expected });
    });
  }

  it('rejects an empty required number', async () => {
    const { store } = await setup();
    const r = validateSettingsForm({ ...toSettingsForm(store.state.project.settings), firstBeat: '' });
    expect(r.ok).toBe(false);
  });
});

describe('applySettings', () => {
  // spectra-scenario: project-settings / Apply changed settings
  it('marks the project unsaved and saves the new bpm', async () => {
    const { s, store } = await setup();
    expect(applySettings(store, { ...store.state.project.settings, bpm: 128 })).toBe(true);
    expect(store.state.unsaved).toBe(true);
    await saveProject(store);
    expect(await s.readText(PROJECT_FILE)).toContain('"bpm": 128');
  });

  // spectra-scenario: project-settings / Confirm without changes
  it('leaves the unsaved state alone when nothing differs', async () => {
    const { store } = await setup();
    expect(applySettings(store, { ...store.state.project.settings })).toBe(false);
    expect(store.state.unsaved).toBe(false);
  });
});

describe('applySettings with hand-edited values', () => {
  // spectra-scenario: project-settings / Confirm without changes
  it('treats a trimmed and rounded confirm as unchanged', async () => {
    const { store } = await setup();
    store.state.project.settings = { ...store.state.project.settings, style: ' 霓虹\n', bpm: 128.00049 };
    const r = validateSettingsForm(toSettingsForm(store.state.project.settings));
    if (!r.ok) throw new Error('invalid');
    expect(applySettings(store, r.settings)).toBe(false);
    expect(store.state.unsaved).toBe(false);
  });
});
