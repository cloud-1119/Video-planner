import { describe, it, expect } from 'vitest';
import { MemoryStorage } from '../storage/memoryStorage';
import { createProject } from './projectCommands';
import { loadAudio } from './audioCommands';
import { createFromTemplate } from './storyboardCommands';
import { drawnLength, outOfRange } from '../timeline/ops';
import type { AudioDecoder } from '../audio/decode';

const decoderOf = (duration: number): AudioDecoder => async () => ({
  duration,
  channels: [new Float32Array([0, 0.5, -0.5, 0])],
});
const failing: AudioDecoder = async () => {
  throw new Error('bad');
};

async function fresh() {
  const s = new MemoryStorage();
  const r = await createProject(s, 't');
  if (!r.ok) throw new Error(r.error);
  return { s, store: r.store };
}

describe('loadAudio', () => {
  // spectra-scenario: audio-timeline / Load an MP3
  it('copies the file into audio/, sets path and duration and marks unsaved', async () => {
    const { s, store } = await fresh();
    expect(await loadAudio(store, new File(['x'], 'song.mp3'), decoderOf(222.5))).toBe(true);
    expect(await s.exists('audio/song.mp3')).toBe(true);
    expect(store.state.project.audio).toEqual({ path: 'audio/song.mp3', duration: 222.5 });
    expect(store.state.unsaved).toBe(true);
    expect(store.peaks!.length).toBeGreaterThan(0);
  });

  // spectra-scenario: audio-timeline / Undecodable file
  it('keeps the previous audio and copies nothing when decoding fails', async () => {
    const { s, store } = await fresh();
    await loadAudio(store, new File(['x'], 'song.mp3'), decoderOf(100));
    store.patch({ unsaved: false });
    const before = await s.list('audio');
    expect(await loadAudio(store, new File(['t'], 'notes.txt'), failing)).toBe(false);
    expect(store.state.message).toBe('無法解碼音訊檔：notes.txt');
    expect(store.state.project.audio).toEqual({ path: 'audio/song.mp3', duration: 100 });
    expect(store.state.unsaved).toBe(false);
    expect(await s.list('audio')).toEqual(before);
  });

  it('a new audio file replaces the previous one in the project', async () => {
    const { store } = await fresh();
    await loadAudio(store, new File(['x'], 'a.mp3'), decoderOf(100));
    await loadAudio(store, new File(['y'], 'b.mp3'), decoderOf(50));
    expect(store.state.project.audio).toEqual({ path: 'audio/b.mp3', duration: 50 });
  });

  // spectra-scenario: audio-timeline / Shorter audio replaces longer audio
  it('keeps clip times when shorter audio replaces longer audio', async () => {
    const { store } = await fresh();
    await loadAudio(store, new File(['x'], 'long.mp3'), decoderOf(300));
    const trackId = store.state.project.tracks[0].id;
    await createFromTemplate(store, { trackId, start: 195 });
    store.mutateProject((p) => (p.clips[0].end = 200));
    await loadAudio(store, new File(['y'], 'short.mp3'), decoderOf(150));
    const { clips, audio } = store.state.project;
    expect(clips[0].end).toBe(200);
    expect(drawnLength(audio!.duration, clips)).toBe(200);
    expect(outOfRange(audio!.duration, clips)).toEqual({ from: 150, to: 200 });
  });
});
