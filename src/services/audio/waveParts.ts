const RATE = 16_000;

function tag(view: DataView, offset: number): string {
  return String.fromCharCode(...new Uint8Array(view.buffer, view.byteOffset + offset, 4));
}

export async function decodeWaveParts(
  file: File,
  decode: (bytes: ArrayBuffer) => Promise<Float32Array>,
  signal?: AbortSignal
): Promise<Float32Array | null> {
  const header = new DataView(await file.slice(0, 12).arrayBuffer());
  if (header.byteLength < 12 || tag(header, 0) !== 'RIFF' || tag(header, 8) !== 'WAVE') return null;
  let format: Uint8Array<ArrayBuffer> | undefined;
  let rate = 0;
  let frameSize = 0;
  let offset = 12;
  while (offset + 8 <= file.size) {
    signal?.throwIfAborted();
    const chunk = new DataView(await file.slice(offset, offset + 8).arrayBuffer());
    const name = tag(chunk, 0);
    const size = chunk.getUint32(4, true);
    offset += 8;
    if (offset + size > file.size) return null;
    if (name === 'fmt ' && size >= 16 && size <= 128) {
      format = new Uint8Array(await file.slice(offset, offset + size).arrayBuffer());
      const fmt = new DataView(format.buffer);
      if (![1, 3, 65534].includes(fmt.getUint16(0, true))) return null;
      rate = fmt.getUint32(4, true);
      frameSize = fmt.getUint16(12, true);
    }
    if (name === 'data' && format && rate && frameSize) {
      const frames = Math.floor(size / frameSize);
      const output = new Float32Array(Math.ceil(frames * RATE / rate));
      const seconds = Math.max(1, Math.min(15, Math.floor(4_194_304 / (rate * frameSize))));
      const step = seconds * rate;
      const lead = new Uint8Array(28 + format.length + (format.length % 2));
      const fields = new DataView(lead.buffer);
      const ascii = new TextEncoder();
      lead.set(ascii.encode('RIFF'), 0);
      lead.set(ascii.encode('WAVEfmt '), 8);
      fields.setUint32(16, format.length, true);
      lead.set(format, 20);
      lead.set(ascii.encode('data'), lead.length - 8);
      for (let first = 0; first < frames; first += step) {
        signal?.throwIfAborted();
        const last = Math.min(frames, first + step);
        const from = Math.max(0, first - rate);
        const to = Math.min(frames, last + rate);
        const bytes = (to - from) * frameSize;
        fields.setUint32(4, lead.length - 8 + bytes, true);
        fields.setUint32(lead.length - 4, bytes, true);
        const part = file.slice(offset + from * frameSize, offset + to * frameSize);
        const pcm = await decode(await new Blob([lead, part]).arrayBuffer());
        const start = first / rate * RATE;
        const count = Math.min(output.length - start, Math.ceil((last - first) * RATE / rate));
        const trim = (first - from) / rate * RATE;
        output.set(pcm.subarray(trim, trim + count), start);
      }
      return output;
    }
    offset += size + (size % 2);
  }
  return null;
}
