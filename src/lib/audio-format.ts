/**
 * The one audio format we store: MP3, mono, 16 kHz, 32 kbps: the quality
 * of a voice note, at about 0.24 MB per minute. The browser produces it and the server accepts
 * nothing else, so both sides share these numbers.
 */
export const AUDIO_RATE = 16_000;
export const AUDIO_KBPS = 32;
export const AUDIO_FRAME_BYTES = 144; // 72 * bitrate / sample rate
export const MAX_AUDIO_MINUTES = 10; // 2.3 MB, well under the 4 MB limit
