import { AppError } from '../../core';

const TARGET_SAMPLE_RATE = 16000;

export async function decodeAudioTo16kMono(file: File): Promise<Float32Array> {
  let audioCtx: AudioContext | null = null;
  try {
    const buffer = await file.arrayBuffer();
    audioCtx = new AudioContext();
    const decoded = await audioCtx.decodeAudioData(buffer);
    const targetLength = Math.max(1, Math.ceil(decoded.duration * TARGET_SAMPLE_RATE));
    const offline = new OfflineAudioContext(1, targetLength, TARGET_SAMPLE_RATE);
    const source = offline.createBufferSource();
    source.buffer = decoded;
    source.connect(offline.destination);
    source.start(0);
    const rendered = await offline.startRendering();
    return new Float32Array(rendered.getChannelData(0));
  } catch (err) {
    throw new AppError(
      'AUDIO_DECODE_FAILED',
      err instanceof Error ? err.message : 'Failed to decode audio',
      err
    );
  } finally {
    if (audioCtx) {
      await audioCtx.close().catch(() => undefined);
    }
  }
}
