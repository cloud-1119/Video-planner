import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryStorage } from '../storage/memoryStorage';
import { createProject } from '../app/projectCommands';
import { createPlayer, type AudioLike } from './player';

function fakeAudio(): AudioLike & { plays: number } {
  const a = {
    currentTime: 0, src: '', paused: true, plays: 0,
    play: async () => { a.plays++; a.paused = false; },
    pause: () => { a.paused = true; },
    addEventListener: () => {},
  };
  return a;
}

beforeEach(() => {
  URL.createObjectURL = vi.fn(() => 'blob:x');
  URL.revokeObjectURL = vi.fn();
});

async function setup() {
  const r = await createProject(new MemoryStorage(), 't');
  if (!r.ok) throw new Error(r.error);
  const audio = fakeAudio();
  const player = createPlayer(r.store, () => audio, () => 0, () => {});
  return { store: r.store, audio, player };
}

describe('player', () => {
  // spectra-scenario: audio-timeline / Seek by clicking the ruler
  it('seek moves the playhead and the audio position', async () => {
    const { store, audio, player } = await setup();
    player.load(new File(['x'], 'song.mp3'));
    player.seek(32.4);
    expect(store.state.playhead).toBe(32.4);
    expect(audio.currentTime).toBe(32.4);
  });

  it('seek without audio still moves the playhead', async () => {
    const { store, audio, player } = await setup();
    player.seek(10);
    expect(store.state.playhead).toBe(10);
    expect(audio.currentTime).toBe(0);
  });

  it('play is disabled (no-op) without audio', async () => {
    const { audio, player } = await setup();
    player.toggle();
    expect(audio.plays).toBe(0);
    expect(player.playing).toBe(false);
  });

  it('toggle plays from the playhead and pauses on the second call', async () => {
    const { store, audio, player } = await setup();
    player.load(new File(['x'], 'song.mp3'));
    store.patch({ playhead: 5 });
    player.toggle();
    expect(audio.plays).toBe(1);
    expect(audio.currentTime).toBe(5);
    expect(player.playing).toBe(true);
    player.toggle();
    expect(player.playing).toBe(false);
    expect(audio.paused).toBe(true);
  });

  it('a rejected play() stops the loop, flips the state back and tells the user', async () => {
    const { store, audio, player } = await setup();
    audio.play = async () => {
      throw new Error('blocked');
    };
    player.load(new File(['x'], 'song.mp3'));
    player.toggle();
    await new Promise((r) => setTimeout(r, 0));
    expect(player.playing).toBe(false);
    expect(store.state.message).toBe('播放失敗：無法播放這個音訊');
  });
});
