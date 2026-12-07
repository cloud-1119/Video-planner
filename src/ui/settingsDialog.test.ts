import { describe, it, expect, beforeEach } from 'vitest';
import { openSettingsDialog } from './settingsDialog';
import { DEFAULT_SETTINGS } from '../model/settings';

const field = (name: string) => document.querySelector<HTMLInputElement>(`[name="${name}"]`)!;
const click = (action: string) => document.querySelector<HTMLButtonElement>(`[data-action="${action}"]`)!.click();
const open = (over = {}, playhead = 0) =>
  openSettingsDialog(document, { settings: { ...DEFAULT_SETTINGS, ...over }, playhead });

beforeEach(() => {
  document.querySelectorAll<HTMLButtonElement>('[data-action="settings-cancel"]').forEach((b) => b.click());
  document.body.innerHTML = '';
});

describe('settings dialog', () => {
  it('is filled with the current values and returns them on confirm', async () => {
    const p = open({ style: '霓虹' });
    expect(field('fps').value).toBe('30');
    expect(field('bpm').value).toBe('');
    expect(field('style').value).toBe('霓虹');
    click('settings-ok');
    expect(await p).toEqual({ ...DEFAULT_SETTINGS, style: '霓虹' });
    expect(document.querySelector('.modal')).toBeNull();
  });

  it('keeps the dialog open and shows the field message for invalid input', () => {
    void open();
    field('fps').value = '0';
    click('settings-ok');
    expect(document.querySelector('[data-error="fps"]')!.textContent).toBe('fps 必須是 1–240 的整數');
    expect(document.querySelector('.modal')).not.toBeNull();
  });

  // spectra-scenario: project-settings / Cancel the dialog
  it('returns null on Escape and on cancel', async () => {
    const p = open();
    field('fps').value = '60';
    field('fps').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(await p).toBeNull();
    const q = open();
    click('settings-cancel');
    expect(await q).toBeNull();
  });

  // spectra-scenario: project-settings / Take the first beat from the playhead
  it('fills the first beat from the playhead without applying it', async () => {
    const p = open({}, 1.2346);
    click('settings-playhead');
    expect(field('firstBeat').value).toBe('1.235');
    expect(document.querySelector('.modal')).not.toBeNull();
    click('settings-ok');
    expect((await p)!.firstBeat).toBe(1.235);
  });

  it('keeps shortcuts away from the page when focus has left the dialog', async () => {
    const seen: string[] = [];
    const spy = (e: KeyboardEvent) => seen.push(e.key);
    document.addEventListener('keydown', spy);
    const press = (key: string) => document.body.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    const p = open();
    press('Delete');
    press('Escape');
    expect(seen).toEqual([]);
    expect(await p).toBeNull();
    press('Delete'); // the dialog's listener is gone after closing
    expect(seen).toEqual(['Delete']);
    document.removeEventListener('keydown', spy);
  });
});

describe('settings dialog with an input method', () => {
  it('ignores Escape while composing', () => {
    void open();
    field('style').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', isComposing: true, bubbles: true }));
    expect(document.querySelector('.modal')).not.toBeNull();
  });
});
