import { AUDIO_KBPS, AUDIO_RATE, MAX_AUDIO_MINUTES } from "./audio-format";

const MAX_INPUT_BYTES = 60 * 1024 * 1024;
const EXTENSIONS = /\.(mp3|m4a|aac|ogg|oga|opus|wav|weba|flac|amr)$/i;
const BLOCK = 1152; // samples per MP3 encoder call

/** Some phones give WhatsApp audios no type at all, so the extension counts too. */
export const isAudio = (file: File) => file.type.startsWith("audio/") || (!file.type.startsWith("video/") && EXTENSIONS.test(file.name));

export type AudioResult = { ok: true; file: File } | { ok: false; reason: "long" | "unreadable" };

/** Length in seconds without decoding the file; null when it does not say. */
function readDuration(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = document.createElement("audio");
    const finish = (seconds: number | null) => {
      clearTimeout(timer);
      audio.removeAttribute("src");
      URL.revokeObjectURL(url);
      resolve(seconds);
    };
    const timer = setTimeout(() => finish(null), 4000);
    audio.preload = "metadata";
    audio.onloadedmetadata = () => finish(Number.isFinite(audio.duration) ? audio.duration : null);
    audio.onerror = () => finish(null);
    audio.src = url;
  });
}

/**
 * Turns any audio the phone can play into a small MP3 made for speech, on the
 * device. Only the sound is kept: titles, dates, location and cover are lost.
 */
export async function compressAudio(file: File, onProgress: (percent: number) => void): Promise<AudioResult> {
  if (file.size > MAX_INPUT_BYTES) return { ok: false, reason: "long" };
  // Checked before decoding: an hour of raw sound could crash a phone tab.
  const limit = MAX_AUDIO_MINUTES * 60 + 1;
  const announced = await readDuration(file);
  if (announced !== null && announced > limit) return { ok: false, reason: "long" };

  try {
    const [{ Mp3Encoder }, data] = await Promise.all([import("@breezystack/lamejs"), file.arrayBuffer()]);
    // An offline context resamples while decoding, which also saves memory.
    const sound = await new OfflineAudioContext(1, 1, AUDIO_RATE).decodeAudioData(data);
    if (sound.duration > limit) return { ok: false, reason: "long" };
    if (sound.length === 0) return { ok: false, reason: "unreadable" };

    const channels = Array.from({ length: sound.numberOfChannels }, (_, i) => sound.getChannelData(i));
    const encoder = new Mp3Encoder(1, AUDIO_RATE, AUDIO_KBPS);
    const parts: Uint8Array<ArrayBuffer>[] = [];
    const keep = (bytes: Uint8Array) => {
      if (bytes.length) parts.push(new Uint8Array(bytes));
    };
    let lastPause = performance.now();
    for (let start = 0; start < sound.length; start += BLOCK) {
      const block = new Int16Array(Math.min(BLOCK, sound.length - start));
      for (let i = 0; i < block.length; i++) {
        let sample = 0;
        for (const channel of channels) sample += channel[start + i];
        block[i] = Math.max(-1, Math.min(1, sample / channels.length)) * 32767;
      }
      keep(encoder.encodeBuffer(block));
      // Lets the page breathe, so it does not look frozen.
      if (performance.now() - lastPause > 60) {
        onProgress(Math.round((start / sound.length) * 100));
        await new Promise((resolve) => setTimeout(resolve));
        lastPause = performance.now();
      }
    }
    keep(encoder.flush());
    return { ok: true, file: new File(parts, `${file.name.replace(/\.[^.]*$/, "")}.mp3`, { type: "audio/mpeg" }) };
  } catch {
    return { ok: false, reason: "unreadable" };
  }
}
