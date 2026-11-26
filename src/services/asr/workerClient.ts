import { AppError, type ModelId } from '../../core';
import {
  PROTOCOL_VERSION,
  type WorkerRequest,
  type WorkerResponse,
} from './protocol';
import type { TranscribeEvent, TranscribeOptions, Transcriber } from './transcriber';

export class WorkerTranscriber implements Transcriber {
  private worker: Worker | null = null;
  private nextId = 1;
  private activeBackend: 'webgpu' | 'wasm' | 'unknown' = 'unknown';
  private activeReject: ((err: AppError) => void) | null = null;
  private loadedModel: ModelId | null = null;

  get backend(): 'webgpu' | 'wasm' | 'unknown' {
    return this.activeBackend;
  }

  private ensureWorker(): Worker {
    if (!this.worker) {
      this.worker = new Worker(new URL('./worker.ts', import.meta.url), {
        type: 'module',
      });
    }
    return this.worker;
  }

  load(modelId: ModelId, onProgress: (pct: number) => void): Promise<void> {
    if (this.loadedModel === modelId && this.worker) {
      return Promise.resolve();
    }
    const worker = this.ensureWorker();
    const id = this.nextId++;

    return new Promise<void>((resolve, reject) => {
      const cleanup = (): void => {
        worker.removeEventListener('message', onMessage);
        worker.removeEventListener('error', onError);
      };
      const onError = (ev: ErrorEvent): void => {
        cleanup();
        reject(new AppError('MODEL_LOAD_FAILED', ev.message || 'Worker error'));
      };
      const onMessage = (ev: MessageEvent<WorkerResponse>): void => {
        const msg = ev.data;
        if (msg.v !== PROTOCOL_VERSION || msg.id !== id) return;
        if (msg.type === 'loadProgress') {
          onProgress(msg.pct);
        } else if (msg.type === 'loaded') {
          this.activeBackend = msg.backend;
          this.loadedModel = modelId;
          cleanup();
          resolve();
        } else if (msg.type === 'error') {
          cleanup();
          reject(new AppError(msg.code, msg.message));
        }
      };

      worker.addEventListener('message', onMessage);
      worker.addEventListener('error', onError);
      const req: WorkerRequest = { v: PROTOCOL_VERSION, id, type: 'load', modelId };
      worker.postMessage(req);
    });
  }

  transcribe(
    audio: Float32Array,
    opts: TranscribeOptions,
    onEvent: (e: TranscribeEvent) => void
  ): Promise<void> {
    this.cancel();
    const worker = this.ensureWorker();
    const id = this.nextId++;

    return new Promise<void>((resolve, reject) => {
      this.activeReject = (err: AppError) => {
        cleanup();
        onEvent({ type: 'error', error: err });
        reject(err);
      };

      const cleanup = (): void => {
        worker.removeEventListener('message', onMessage);
        worker.removeEventListener('error', onError);
        this.activeReject = null;
      };

      const onError = (ev: ErrorEvent): void => {
        const err = new AppError('TRANSCRIBE_FAILED', ev.message || 'Worker error');
        cleanup();
        onEvent({ type: 'error', error: err });
        reject(err);
      };

      const onMessage = (ev: MessageEvent<WorkerResponse>): void => {
        const msg = ev.data;
        if (msg.v !== PROTOCOL_VERSION || msg.id !== id) return;
        if (msg.type === 'progress') {
          onEvent({
            type: 'progress',
            processedSec: msg.processedSec,
            totalSec: msg.totalSec,
          });
        } else if (msg.type === 'chunk') {
          onEvent({
            type: 'chunk',
            cues: msg.cues,
            ...(msg.words ? { words: msg.words } : {}),
          });
        } else if (msg.type === 'done') {
          cleanup();
          onEvent({ type: 'done' });
          resolve();
        } else if (msg.type === 'error') {
          const err = new AppError(msg.code, msg.message);
          cleanup();
          onEvent({ type: 'error', error: err });
          reject(err);
        }
      };

      worker.addEventListener('message', onMessage);
      worker.addEventListener('error', onError);
      const req: WorkerRequest = {
        v: PROTOCOL_VERSION,
        id,
        type: 'transcribe',
        audio,
        language: opts.language,
        wantWords: opts.wantWords,
      };
      worker.postMessage(req, [audio.buffer]);
    });
  }

  cancel(): void {
    if (this.activeReject) {
      const reject = this.activeReject;
      this.activeReject = null;
      if (this.worker) {
        this.worker.terminate();
        this.worker = null;
        this.loadedModel = null;
      }
      reject(new AppError('TRANSCRIBE_CANCELLED', 'Cancelled'));
    }
  }
}
