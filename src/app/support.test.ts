import { describe, it, expect } from 'vitest';
import { isFsAccessSupported, UNSUPPORTED_MESSAGE } from './support';

describe('browser support check', () => {
  // spectra-scenario: project-workspace / Unsupported browser
  it('detects showDirectoryPicker and carries the Chrome/Edge 122 message', () => {
    expect(isFsAccessSupported({} as unknown as Window)).toBe(false);
    expect(isFsAccessSupported({ showDirectoryPicker: () => {} } as unknown as Window)).toBe(true);
    expect(UNSUPPORTED_MESSAGE).toContain('需要 Chrome 或 Edge 122 以上版本');
  });
});
