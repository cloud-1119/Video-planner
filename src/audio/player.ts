import type { AppStore } from '../app/store';

export interface AudioLike {
  currentTime: number;
  src: string;
  paused: boolean;
  play(): Promise<void>;
  pause(): void;
  addEventListener(type: 'ended', fn: () => void): void;
  load?(): void;
}

export interface Player {
  load(file: File | null): void;
  toggle(): void;
  seek(time: number): void;
  readonly playing: boolean;
  destroy(): void;
}

export function createPlayer(
  store: AppStore,
  makeAudio: () => AudioLike = () => new Audio() as unknown as AudioLike,
  raf: (cb: () => void) => number = (cb) => requestAnimationFrame(cb),
  caf: (id: number) => void = (id) => cancelAnimationFrame(id),
): Player {
  const audio = makeAudio();
  let url: string | null = null;
  let loaded = false;
  let frame = 0;
  let playing = false;

  const tick = () => {
    if (!playing) return;
    store.patch({ playhead: audio.currentTime });
    frame = raf(tick);
  };

  const stop = () => {
    playing = false;
    caf(frame);
    audio.pause();
  };

  audio.addEventListener('ended', () => {
    playing = false;
    caf(frame);
    store.patch({});
  });

  return {
    load(file) {
      stop();
      if (url) URL.revokeObjectURL(url);
      url = null;
      loaded = false;
      if (file) {
        url = URL.createObjectURL(file);
        audio.src = url;
        loaded = true;
      } else {
        audio.src = '';
      }
      store.patch({});
    },
    toggle() {
      if (!loaded) return;
      if (playing) {
        stop();
        store.patch({});
        return;
      }
      audio.currentTime = store.state.playhead;
      playing = true;
      void audio.play().catch(() => {
        playing = false;
        caf(frame);
        store.notify('播放失敗：無法播放這個音訊');
      });
      frame = raf(tick);
      store.patch({});
    },
    seek(time) {
      const t = Math.max(0, time);
      if (loaded) audio.currentTime = t;
      store.patch({ playhead: t });
    },
    get playing() {
      return playing;
    },
    destroy() {
      stop();
      if (url) URL.revokeObjectURL(url);
    },
  };
}
