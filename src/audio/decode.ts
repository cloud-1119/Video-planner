export interface DecodedAudio {
  duration: number;
  channels: Float32Array[];
}

export type AudioDecoder = (file: File) => Promise<DecodedAudio>;

/** Decodes with the browser's Web Audio API. Throws when the format is unsupported. */
export const decodeWithWebAudio: AudioDecoder = async (file) => {
  const Ctx: typeof AudioContext =
    window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new Ctx();
  try {
    const buf = await ctx.decodeAudioData(await file.arrayBuffer());
    const channels: Float32Array[] = [];
    for (let i = 0; i < buf.numberOfChannels; i++) channels.push(buf.getChannelData(i));
    return { duration: buf.duration, channels };
  } finally {
    void ctx.close();
  }
};
