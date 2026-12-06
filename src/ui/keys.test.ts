import { describe, it, expect } from 'vitest';
import { isTextField } from './keys';

describe('isTextField', () => {
  // spectra-scenario: audio-timeline / Space while editing text
  it('treats textarea, text input and select as text fields so Space does not toggle playback', () => {
    expect(isTextField(document.createElement('textarea'))).toBe(true);
    const text = document.createElement('input');
    expect(isTextField(text)).toBe(true);
    expect(isTextField(document.createElement('select'))).toBe(true);
  });
  it('does not treat the page, buttons or file inputs as text fields', () => {
    expect(isTextField(document.body)).toBe(false);
    expect(isTextField(document.createElement('button'))).toBe(false);
    const file = document.createElement('input');
    file.type = 'file';
    expect(isTextField(file)).toBe(false);
    expect(isTextField(null)).toBe(false);
  });
});
