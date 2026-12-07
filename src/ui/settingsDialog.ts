import { round3 } from '../model/round';
import { toSettingsForm, validateSettingsForm, type ProjectSettings, type SettingsForm } from '../model/settings';

const FIELDS: Array<[keyof ProjectSettings, string]> = [
  ['fps', '影格率（fps）'],
  ['width', '寬度'],
  ['height', '高度'],
  ['bpm', 'BPM（可留空）'],
  ['beatsPerBar', '每小節拍數'],
  ['firstBeat', '第一拍時間（秒）'],
  ['style', '全域風格說明'],
];

/** Resolves with the validated settings, or null when cancelled. */
export function openSettingsDialog(
  doc: Document, init: { settings: ProjectSettings; playhead: number },
): Promise<ProjectSettings | null> {
  return new Promise((resolve) => {
    const overlay = doc.createElement('div');
    overlay.className = 'modal';
    const box = doc.createElement('div');
    box.className = 'modal__box settings';
    const heading = doc.createElement('p');
    heading.textContent = '專案設定';
    box.append(heading);

    const values = toSettingsForm(init.settings);
    const inputs = {} as Record<keyof ProjectSettings, HTMLInputElement | HTMLTextAreaElement>;
    const errors = {} as Record<keyof ProjectSettings, HTMLElement>;
    const mk = (label: string, action: string, onClick: () => void, cls = '') => {
      const b = doc.createElement('button');
      b.type = 'button';
      b.className = `btn ${cls}`.trim();
      b.dataset.action = action;
      b.textContent = label;
      b.addEventListener('click', onClick);
      return b;
    };

    for (const [name, label] of FIELDS) {
      const wrap = doc.createElement('label');
      wrap.className = 'settings__field';
      const text = doc.createElement('span');
      text.textContent = label;
      const input = doc.createElement(name === 'style' ? 'textarea' : 'input');
      input.name = name;
      input.value = values[name];
      const error = doc.createElement('small');
      error.className = 'settings__error';
      error.dataset.error = name;
      inputs[name] = input;
      errors[name] = error;
      wrap.append(text, input);
      if (name === 'firstBeat') {
        wrap.append(mk('使用播放頭時間', 'settings-playhead', () => (input.value = String(round3(init.playhead)))));
      }
      wrap.append(error);
      box.append(wrap);
    }

    // Capture on window so keys stay in the dialog even after a click moved focus to <body>.
    const win = doc.defaultView!;
    const onKey = (e: KeyboardEvent) => {
      e.stopPropagation();
      if (e.isComposing || e.keyCode === 229) return; // Escape here cancels the IME candidate
      if (e.key === 'Escape') done(null);
      if ((e.ctrlKey || e.metaKey) && ['s', 'k'].includes(e.key.toLowerCase())) e.preventDefault();
    };
    win.addEventListener('keydown', onKey, true);

    const done = (result: ProjectSettings | null) => {
      win.removeEventListener('keydown', onKey, true);
      overlay.remove();
      resolve(result);
    };
    const confirm = () => {
      const form = Object.fromEntries(FIELDS.map(([n]) => [n, inputs[n].value])) as SettingsForm;
      const r = validateSettingsForm(form);
      if (r.ok) return done(r.settings);
      for (const [n] of FIELDS) errors[n].textContent = r.errors[n] ?? '';
    };
    const row = doc.createElement('div');
    row.className = 'modal__row';
    row.append(mk('確定', 'settings-ok', confirm, 'btn--primary'), mk('取消', 'settings-cancel', () => done(null)));
    box.append(row);
    overlay.append(box);
    doc.body.append(overlay);
    inputs.fps.focus();
  });
}
