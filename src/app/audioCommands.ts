import type { AudioDecoder } from '../audio/decode';
import { BASE_BUCKETS_PER_SECOND, computePeaks } from '../audio/peaks';
import type { AppStore } from './store';
import { errMsg } from './projectCommands';

export const AUDIO_DIR = 'audio';

/** Decodes first so a bad file copies nothing. Returns true when the project's audio was replaced. */
export async function loadAudio(store: AppStore, file: File, decode: AudioDecoder): Promise<boolean> {
  let decoded;
  try {
    decoded = await decode(file);
  } catch {
    store.notify(`無法解碼音訊檔：${file.name}`);
    return false;
  }
  try {
    const path = await store.storage.copyIn(file, AUDIO_DIR);
    store.mutateProject((p) => {
      p.audio = { path, duration: decoded.duration };
    });
  } catch (e) {
    store.notify(`儲存失敗：${errMsg(e)}`);
    return false;
  }
  setDecodedAudio(store, decoded);
  return true;
}

export function setDecodedAudio(store: AppStore, decoded: { duration: number; channels: Float32Array[] } | null): void {
  if (!decoded) {
    store.peaks = null;
  } else {
    store.peaks = computePeaks(decoded.channels, Math.max(1, Math.ceil(decoded.duration * BASE_BUCKETS_PER_SECOND)));
  }
  store.patch({ audioVersion: store.state.audioVersion + 1 });
}

/** Decodes the project's existing audio file (when opening a project). Failure leaves the audio undecoded. */
export async function loadExistingAudio(store: AppStore, decode: AudioDecoder): Promise<File | null> {
  const audio = store.state.project.audio;
  if (!audio) return null;
  try {
    const file = await store.storage.getFile(audio.path);
    setDecodedAudio(store, await decode(file));
    return file;
  } catch {
    store.notify(`無法載入音訊檔：${audio.path}`);
    return null;
  }
}
