export const UNSUPPORTED_TIP = '此瀏覽器不支援語音輸入，可改用 Windows 的 Win+H';
export const LANGUAGES = [
  { code: 'zh-TW', label: '中文 zh-TW' },
  { code: 'en-US', label: 'English en-US' },
  { code: 'ja-JP', label: '日本語 ja-JP' },
];

export interface RecognitionResultLike {
  isFinal: boolean;
  0: { transcript: string };
}
export interface RecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<RecognitionResultLike>;
}
export interface RecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: RecognitionEventLike) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}
export type RecognitionCtor = new () => RecognitionLike;

export function getRecognitionCtor(win: Window): RecognitionCtor | null {
  const w = win as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function errorMessage(code: string): string {
  if (code === 'not-allowed') return '麥克風權限被拒絕';
  if (code === 'network') return '語音辨識需要網路連線';
  return code;
}

/** Inserts text at the caret (replacing any selection) and returns the new caret position. */
export function insertAtCaret(field: HTMLInputElement | HTMLTextAreaElement, text: string): void {
  const start = field.selectionStart ?? field.value.length;
  const end = field.selectionEnd ?? start;
  field.value = field.value.slice(0, start) + text + field.value.slice(end);
  const caret = start + text.length;
  field.setSelectionRange(caret, caret);
}

export interface VoiceInputOptions {
  win: Window;
  /** Field that currently receives dictation. */
  getField(): HTMLInputElement | HTMLTextAreaElement;
  /** Called after each insertion so the editor can mark itself edited. */
  onInserted(): void;
  onError(message: string): void;
  interimEl: HTMLElement;
}

export interface VoiceInput {
  button: HTMLButtonElement;
  select: HTMLSelectElement;
  listening(): boolean;
}

export function createVoiceInput(opts: VoiceInputOptions): VoiceInput {
  const Ctor = getRecognitionCtor(opts.win);
  const button = document.createElement('button');
  button.className = 'btn';
  button.dataset.action = 'voice';
  button.textContent = '🎤 語音';
  const select = document.createElement('select');
  select.dataset.role = 'voice-lang';
  for (const l of LANGUAGES) {
    const o = document.createElement('option');
    o.value = l.code;
    o.textContent = l.label;
    select.append(o);
  }
  select.value = 'zh-TW';

  let rec: RecognitionLike | null = null;
  let listening = false;

  const setListening = (v: boolean) => {
    listening = v;
    button.classList.toggle('btn--listening', v);
    button.textContent = v ? '● 聆聽中…' : '🎤 語音';
    if (!v) opts.interimEl.textContent = '';
  };

  if (!Ctor) {
    button.disabled = true;
    select.disabled = true;
    button.title = UNSUPPORTED_TIP;
  } else {
    button.addEventListener('mousedown', (e) => e.preventDefault()); // keep the caret in the field
    button.addEventListener('click', () => {
      if (listening) {
        rec?.stop();
        return;
      }
      const field = opts.getField();
      rec = new Ctor();
      rec.lang = select.value;
      rec.continuous = true;
      rec.interimResults = true;
      rec.onresult = (e) => {
        let interim = '';
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const r = e.results[i];
          if (r.isFinal) {
            const target = opts.getField();
            insertAtCaret(target, r[0].transcript);
            opts.onInserted();
          } else {
            interim += r[0].transcript;
          }
        }
        opts.interimEl.textContent = interim;
      };
      rec.onerror = (e) => {
        opts.onError(errorMessage(e.error));
        setListening(false);
      };
      rec.onend = () => setListening(false);
      field.focus();
      try {
        rec.start();
        setListening(true);
      } catch (err) {
        opts.onError(err instanceof Error ? err.message : String(err));
      }
    });
  }
  return { button, select, listening: () => listening };
}
