import { AppError, type ModelId } from '../../core';
import AsrWorker from './worker?worker&inline';
import { PROTOCOL_VERSION, type WorkerRequest, type WorkerResponse } from './protocol';
import type { TranscribeEvent, TranscribeOptions, Transcriber } from './transcriber';

const SAMPLE_RATE = 16_000;
const SEGMENT_SAMPLES = 60 * SAMPLE_RATE;
const STALL_MS = 180_000;

export class WorkerTranscriber implements Transcriber {
  private worker: Worker | null = null;
  private nextId = 1;
  private generation = 0;
  private activeBackend: 'webgpu' | 'wasm' | 'unknown' = 'unknown';
  private loadedModel: ModelId | null = null;
  private abort: (() => void) | null = null;
  private wasmOnly = false;

  constructor(private readonly createWorker = (name: string): Worker => new AsrWorker({ name })) {}

  get backend(): 'webgpu' | 'wasm' | 'unknown' {
    return this.activeBackend;
  }

  private dispose(): void {
    this.worker?.terminate();
    this.worker = null;
    this.loadedModel = null;
    this.activeBackend = 'unknown';
  }

  private request(
    req: WorkerRequest,
    onMessage: (response: WorkerResponse) => boolean,
    transfer: Transferable[] = []
  ): Promise<void> {
    const worker = this.worker ??= this.createWorker(this.wasmOnly ? 'asr-wasm' : 'asr-auto');
    return new Promise((resolve, reject) => {
      let timer: ReturnType<typeof setTimeout>;
      const cleanup = (): void => {
        clearTimeout(timer);
        worker.removeEventListener('message', receive);
        worker.removeEventListener('error', failed);
        this.abort = null;
      };
      const fail = (err: unknown): void => {
        cleanup();
        reject(err);
      };
      const arm = (): void => {
        clearTimeout(timer);
        timer = setTimeout(() => fail(new AppError('WEBGPU_UNAVAILABLE', 'ASR worker timed out')), STALL_MS);
      };
      const failed = (event: ErrorEvent): void => fail(new AppError('TRANSCRIBE_FAILED', event.message));
      const receive = (event: MessageEvent<WorkerResponse>): void => {
        const msg = event.data;
        if (msg.id !== req.id || msg.v !== PROTOCOL_VERSION) return;
        if (msg.type === 'error') return fail(new AppError(msg.code, msg.message));
        arm();
        if (onMessage(msg)) {
          cleanup();
          resolve();
        }
      };
      this.abort = () => fail(new AppError('TRANSCRIBE_CANCELLED', 'Cancelled'));
      worker.addEventListener('message', receive);
      worker.addEventListener('error', failed);
      arm();
      try {
        worker.postMessage(req, transfer);
      } catch (err) {
        fail(err);
      }
    });
  }

  private async loadModel(modelId: ModelId, progress: (pct: number) => void): Promise<void> {
    await this.request({ v: 1, id: this.nextId++, type: 'load', modelId }, msg => {
      if (msg.type === 'loadProgress') progress(msg.pct);
      if (msg.type !== 'loaded') return false;
      this.activeBackend = msg.backend;
      this.loadedModel = modelId;
      return true;
    });
  }

  async load(modelId: ModelId, onProgress: (pct: number) => void): Promise<void> {
    this.cancel();
    if (this.loadedModel === modelId) return;
    const generation = this.generation;
    this.dispose();
    try {
      await this.loadModel(modelId, onProgress);
    } catch (err) {
      if (generation !== this.generation) throw err;
      this.dispose();
      if (this.wasmOnly || !(err instanceof AppError) || err.code !== 'WEBGPU_UNAVAILABLE') throw err;
      this.wasmOnly = true;
      await this.loadModel(modelId, onProgress).catch(error => {
        if (generation === this.generation) this.dispose();
        throw error;
      });
    }
  }

  async transcribe(audio: Float32Array, opts: TranscribeOptions, onEvent: (e: TranscribeEvent) => void): Promise<void> {
    const model = this.loadedModel;
    this.cancel();
    const generation = this.generation;
    let cueNumber = 1;
    try {
      if (!model) throw new AppError('MODEL_LOAD_FAILED', 'Model has not been loaded');
      if (!this.loadedModel) await this.loadModel(model, () => undefined);
      for (let start = 0; start < audio.length; start += SEGMENT_SAMPLES) {
        const end = Math.min(start + SEGMENT_SAMPLES, audio.length);
        const offset = start / SAMPLE_RATE;
        const run = async (): Promise<void> => {
          const pcm = audio.slice(start, end);
          const chunks: Extract<WorkerResponse, { type: 'chunk' }>[] = [];
          await this.request({
            v: 1, id: this.nextId++, type: 'transcribe', audio: pcm,
            language: opts.language, wantWords: opts.wantWords,
          }, msg => {
            if (msg.type === 'chunk') chunks.push(msg);
            return msg.type === 'done';
          }, [pcm.buffer]);
          if (generation !== this.generation) throw new AppError('TRANSCRIBE_CANCELLED', 'Cancelled');
          for (const chunk of chunks) {
            onEvent({
              type: 'chunk',
              cues: chunk.cues.map(cue => ({ ...cue, id: `cue-${cueNumber++}`, start: cue.start + offset, end: cue.end + offset })),
              ...(chunk.words ? { words: chunk.words.map(w => ({ ...w, start: w.start + offset, end: w.end + offset })) } : {}),
            });
          }
        };
        try {
          await run();
        } catch (err) {
          if (generation !== this.generation || this.activeBackend !== 'webgpu') throw err;
          this.dispose();
          this.wasmOnly = true;
          await this.loadModel(model, () => undefined);
          await run();
        }
        onEvent({ type: 'progress', processedSec: end / SAMPLE_RATE, totalSec: audio.length / SAMPLE_RATE });
      }
      onEvent({ type: 'done' });
    } catch (cause) {
      if (generation === this.generation) this.dispose();
      const error = cause instanceof AppError ? cause : new AppError('TRANSCRIBE_FAILED', String(cause));
      onEvent({ type: 'error', error });
      throw error;
    }
  }

  cancel(): void {
    this.generation++;
    if (this.abort) {
      this.abort();
      this.dispose();
    }
  }
}
