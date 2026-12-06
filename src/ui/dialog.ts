import type { UnsavedChoice } from '../app/editorCommands';

/** Modal with three buttons: save / discard / cancel. */
export function askSaveDiscardCancel(message: string): Promise<UnsavedChoice> {
  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.className = 'modal';
    const box = document.createElement('div');
    box.className = 'modal__box';
    const text = document.createElement('p');
    text.textContent = message;
    const row = document.createElement('div');
    row.className = 'modal__row';
    const done = (c: UnsavedChoice) => {
      overlay.remove();
      resolve(c);
    };
    const mk = (label: string, choice: UnsavedChoice, cls = '') => {
      const b = document.createElement('button');
      b.className = `btn ${cls}`.trim();
      b.dataset.choice = choice;
      b.textContent = label;
      b.addEventListener('click', () => done(choice));
      return b;
    };
    row.append(mk('儲存', 'save', 'btn--primary'), mk('捨棄', 'discard'), mk('取消', 'cancel'));
    box.append(text, row);
    overlay.append(box);
    overlay.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') done('cancel');
    });
    document.body.append(overlay);
    row.querySelector<HTMLElement>('[data-choice="save"]')!.focus();
  });
}
