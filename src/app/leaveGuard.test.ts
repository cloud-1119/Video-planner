import { describe, it, expect } from 'vitest';
import { installLeaveGuard } from './leaveGuard';

describe('installLeaveGuard', () => {
  const fire = () => {
    const e = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(e);
    return e.defaultPrevented;
  };

  // spectra-scenario: project-workspace / Leaving with unsaved changes
  it('asks the browser to confirm while the project is unsaved, and stays silent otherwise', () => {
    let unsaved = true;
    const off = installLeaveGuard(window, () => unsaved);
    expect(fire()).toBe(true);
    unsaved = false;
    expect(fire()).toBe(false);
    off();
    unsaved = true;
    expect(fire()).toBe(false);
  });
});
