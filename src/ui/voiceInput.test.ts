import { describe, it, expect } from 'vitest';
import {
  createVoiceInput, insertAtCaret, errorMessage, UNSUPPORTED_TIP,
  type RecognitionLike, type RecognitionEventLike,
} from './voiceInput';

class FakeRec implements RecognitionLike {
  static last: FakeRec;
  lang = ''; continuous = false; interimResults = false;
  onresult: RecognitionLike['onresult'] = null;
  onerror: RecognitionLike['onerror'] = null;
  onend: RecognitionLike['onend'] = null;
  started = false;
  constructor() { FakeRec.last = this; }
  start() { this.started = true; }
  stop() { this.started = false; this.onend?.(); }
}
const winWith = (ctor?: unknown) => ({ SpeechRecognition: ctor }) as unknown as Window;
const result = (text: string, isFinal: boolean): RecognitionEventLike => ({
  resultIndex: 0,
  results: [{ isFinal, 0: { transcript: text } }],
});

function setup(ctor: unknown) {
  const body = document.createElement('textarea');
  document.body.append(body);
  const interim = document.createElement('div');
  const errors: string[] = [];
  let inserted = 0;
  const v = createVoiceInput({
    win: winWith(ctor), getField: () => body, onInserted: () => inserted++,
    onError: (m) => errors.push(m), interimEl: interim,
  });
  return { body, interim, errors, v, inserted: () => inserted };
}

describe('voice input', () => {
  // spectra-scenario: storyboard-editor / Dictate into the body
  it('inserts a final result at the caret and marks the editor edited', () => {
    const { body, v, inserted } = setup(FakeRec);
    body.value = '## 行為\n';
    body.setSelectionRange(6, 6);
    v.button.click();
    FakeRec.last.onresult!(result('鏡頭緩慢推進', true));
    expect(body.value).toBe('## 行為\n鏡頭緩慢推進'.replace('\n鏡', '\n鏡'));
    expect(body.value.startsWith('## 行為')).toBe(true);
    expect(body.value).toContain('鏡頭緩慢推進');
    expect(inserted()).toBe(1);
  });

  it('inserts exactly at the caret position', () => {
    const f = document.createElement('textarea');
    f.value = 'AB';
    f.setSelectionRange(1, 1);
    insertAtCaret(f, '中');
    expect(f.value).toBe('A中B');
    expect(f.selectionStart).toBe(2);
  });

  it('previews interim text and clears it when listening ends', () => {
    const { interim, v } = setup(FakeRec);
    v.button.click();
    expect(v.listening()).toBe(true);
    FakeRec.last.onresult!(result('鏡頭', false));
    expect(interim.textContent).toBe('鏡頭');
    v.button.click(); // second click stops listening
    expect(v.listening()).toBe(false);
    expect(interim.textContent).toBe('');
  });

  it('uses the selected language, defaulting to zh-TW', () => {
    const { v } = setup(FakeRec);
    expect(v.select.value).toBe('zh-TW');
    v.select.value = 'ja-JP';
    v.button.click();
    expect(FakeRec.last.lang).toBe('ja-JP');
  });

  // spectra-scenario: storyboard-editor / Microphone denied
  it('shows the denied message and leaves the text unchanged', () => {
    const { body, errors, v } = setup(FakeRec);
    body.value = '原文';
    v.button.click();
    FakeRec.last.onerror!({ error: 'not-allowed' });
    expect(errors).toEqual(['麥克風權限被拒絕']);
    expect(body.value).toBe('原文');
    expect(v.listening()).toBe(false);
  });

  it('maps network and unknown errors', () => {
    expect(errorMessage('network')).toBe('語音辨識需要網路連線');
    expect(errorMessage('no-speech')).toBe('no-speech');
  });

  it('is disabled with a tooltip when the API is unavailable', () => {
    const { v } = setup(null);
    expect(v.button.disabled).toBe(true);
    expect(v.button.title).toBe(UNSUPPORTED_TIP);
  });
});
