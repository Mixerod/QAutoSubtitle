import collector from './collector.js?raw';

const RATE = 16_000;

export async function decodeMediaStream(file: File, signal?: AbortSignal): Promise<Float32Array> {
  signal?.throwIfAborted();
  const context = new AudioContext({ sampleRate: RATE });
  const media = document.createElement('audio');
  const url = URL.createObjectURL(file);
  const module = URL.createObjectURL(new Blob([collector], { type: 'text/javascript' }));
  const source = context.createMediaElementSource(media);
  let node: AudioWorkletNode | undefined;
  const lifetime = new AbortController();
  const options = { signal: lifetime.signal };
  try {
    return await new Promise<Float32Array>((resolve, reject) => {
      const fail = (): void => reject(new Error(media.error?.message || 'Media stream failed'));
      signal?.addEventListener('abort', () => reject(signal.reason), options);
      media.addEventListener('error', fail, options);
      media.addEventListener('loadedmetadata', () => {
        void (async () => {
          const length = Math.ceil(media.duration * RATE);
          if (!Number.isSafeInteger(length) || length < 1) throw new Error('Invalid media duration');
          const pcm = new Float32Array(length);
          await context.audioWorklet.addModule(module);
          signal?.throwIfAborted();
          node = new AudioWorkletNode(context, 'pcm-collector', {
            channelCount: 1, channelCountMode: 'explicit', channelInterpretation: 'speakers',
          });
          node.onprocessorerror = fail;
          source.connect(node);
          node.connect(context.destination);
          const spans: { first: number; last: number; output: number }[] = [];
          const frame = (): number => Math.round(context.currentTime * RATE);
          media.addEventListener('playing', () => {
            const first = frame();
            const previous = spans[spans.length - 1];
            if (previous) previous.last = Math.min(previous.last, first);
            spans.push({ first, last: Infinity, output: Math.round(media.currentTime * RATE) });
          }, options);
          media.addEventListener('waiting', () => {
            const span = spans[spans.length - 1];
            if (span) span.last = frame();
          }, options);
          node.port.onmessage = (event: MessageEvent<{ start: number; length: number; samples: Float32Array } | null>) => {
            if (!event.data) {
              resolve(pcm);
              return;
            }
            const { start, length: count, samples } = event.data;
            for (const span of spans) {
              const from = Math.max(start, span.first, span.first - span.output);
              const to = Math.min(start + count, span.last, span.first + pcm.length - span.output);
              if (from < to) pcm.set(samples.subarray(from - start, to - start), span.output + from - span.first);
            }
            while (spans.length > 1 && (spans[0]?.last ?? Infinity) <= start + count) spans.shift();
          };
          media.addEventListener('ended', () => node?.port.postMessage('flush'), options);
          await media.play();
          await context.resume();
        })().catch(reject);
      }, options);
      media.preload = 'auto';
      media.src = url;
    });
  } finally {
    lifetime.abort();
    media.pause();
    source.disconnect();
    node?.disconnect();
    node?.port.close();
    media.removeAttribute('src');
    media.load();
    URL.revokeObjectURL(module);
    URL.revokeObjectURL(url);
    await context.close();
  }
}
