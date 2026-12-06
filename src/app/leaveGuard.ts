/** Asks the browser to confirm leaving the page while `isUnsaved()` is true. Returns an uninstall function. */
export function installLeaveGuard(target: Window, isUnsaved: () => boolean): () => void {
  const handler = (e: BeforeUnloadEvent) => {
    if (!isUnsaved()) return;
    e.preventDefault();
    e.returnValue = '';
  };
  target.addEventListener('beforeunload', handler);
  return () => target.removeEventListener('beforeunload', handler);
}
