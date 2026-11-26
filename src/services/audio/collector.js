const packetSize = 4096;

class PcmCollector extends globalThis.AudioWorkletProcessor {
  constructor() {
    super();
    this.samples = new Float32Array(packetSize);
    this.used = 0;
    this.start = 0;
    this.port.onmessage = () => {
      this.flush();
      this.port.postMessage(null);
    };
  }

  flush() {
    if (this.used === 0) return;
    this.port.postMessage({ start: this.start, length: this.used, samples: this.samples }, [this.samples.buffer]);
    this.samples = new Float32Array(packetSize);
    this.used = 0;
  }

  process(inputs) {
    const mono = inputs[0]?.[0];
    if (!mono) return true;
    let offset = 0;
    while (offset < mono.length) {
      if (this.used === 0) this.start = globalThis.currentFrame + offset;
      const count = Math.min(packetSize - this.used, mono.length - offset);
      this.samples.set(mono.subarray(offset, offset + count), this.used);
      offset += count;
      this.used += count;
      if (this.used === packetSize) this.flush();
    }
    return true;
  }
}

globalThis.registerProcessor('pcm-collector', PcmCollector);
