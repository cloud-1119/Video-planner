/** True when keyboard focus is in a field where typing should not trigger timeline shortcuts. */
export function isTextField(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (tag === 'INPUT') {
    const type = (target as HTMLInputElement).type;
    return !['button', 'checkbox', 'radio', 'file', 'range'].includes(type);
  }
  return false;
}

let altUsed = false;

/** Call when Alt modified a mouse action, so releasing it does not move focus to the browser menu. */
export function markAltUsed(): void {
  altUsed = true;
}

export function onAltRelease(e: KeyboardEvent): void {
  if (e.key !== 'Alt' || !altUsed) return;
  e.preventDefault();
  altUsed = false;
}
