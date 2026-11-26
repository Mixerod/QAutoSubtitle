import { AppError } from '../../core';

import { decodeWaveParts } from './waveParts';
import { decodeMediaStream } from './mediaStream';

const TARGET_SAMPLE_RATE = 16000;

async function decodeBuffer(buffer: ArrayBuffer): Promise<Float32Array> {
  const audioCtx = new OfflineAudioContext(1, 1, TARGET_SAMPLE_RATE);
  const decoded = await audioCtx.decodeAudioData(buffer);
  if (decoded.numberOfChannels === 1) return decoded.getChannelData(0);
  const targetLength = Math.max(1, Math.ceil(decoded.duration * TARGET_SAMPLE_RATE));
  const offline = new OfflineAudioContext(1, targetLength, TARGET_SAMPLE_RATE);
  const source = offline.createBufferSource();
  source.buffer = decoded;
  source.connect(offline.destination);
  source.start(0);
  const rendered = await offline.startRendering();
  source.disconnect();
  source.buffer = null;
  return rendered.getChannelData(0);
}

export async function decodeAudioTo16kMono(file: File, signal?: AbortSignal, duration = 0): Promise<Float32Array> {
  try {
    signal?.throwIfAborted();
    if (file.size > 32 * 1024 * 1024 || duration >= 600) {
      const wave = await decodeWaveParts(file, decodeBuffer, signal);
      signal?.throwIfAborted();
      return wave ?? await decodeMediaStream(file, signal);
    }
    return await decodeBuffer(await file.arrayBuffer());
  } catch (err) {
    throw new AppError(
      'AUDIO_DECODE_FAILED',
      err instanceof Error ? err.message : 'Failed to decode audio',
      err
    );
  }
}
