import {
  env,
  pipeline,
  type AutomaticSpeechRecognitionOutput,
  type AutomaticSpeechRecognitionPipelineType,
} from '@huggingface/transformers';
import type { Cue, ErrorCode, ModelId, Word } from '../../core';
import { PROTOCOL_VERSION, type WorkerRequest, type WorkerResponse } from './protocol';

const MODEL_REPO: Record<ModelId, string> = {
  'whisper-tiny': 'Xenova/whisper-tiny',
  'whisper-base': 'Xenova/whisper-base',
  'whisper-small': 'Xenova/whisper-small',
};

const SAMPLE_RATE = 16000;
const SEGMENT_SEC = 60;

let activePipeline: AutomaticSpeechRecognitionPipelineType | null = null;
let loadedModelId: ModelId | null = null;
let activeBackend: 'webgpu' | 'wasm' = 'wasm';
let cancelled = false;

function post(msg: WorkerResponse): void {
  self.postMessage(msg);
}

function postError(id: number, code: ErrorCode, message: string): void {
  post({ v: PROTOCOL_VERSION, id, type: 'error', code, message });
}

async function hasWebGpuAdapter(): Promise<boolean> {
  if (!('gpu' in navigator)) return false;
  try {
    const gpu = navigator.gpu as { requestAdapter(): Promise<unknown | null> };
    const adapter = await gpu.requestAdapter();
    return adapter !== null;
  } catch {
    return false;
  }
}

async function createAsrPipeline(
  repo: string,
  device: 'webgpu' | 'wasm',
  id: number
): Promise<AutomaticSpeechRecognitionPipelineType> {
  const create = pipeline as unknown as (
    task: 'automatic-speech-recognition',
    model: string,
    options: Record<string, unknown>
  ) => Promise<AutomaticSpeechRecognitionPipelineType>;

  const fileTotals = new Map<string, number>();
  const fileLoaded = new Map<string, number>();

  return create('automatic-speech-recognition', repo, {
    device,
    dtype: device === 'webgpu' ? 'fp32' : 'q8',
    progress_callback: (info: { file?: string; loaded?: number; total?: number }) => {
      if (info.file && typeof info.total === 'number' && info.total > 0) {
        fileTotals.set(info.file, info.total);
        fileLoaded.set(info.file, info.loaded ?? 0);
        let sumTotal = 0;
        let sumLoaded = 0;
        for (const t of fileTotals.values()) sumTotal += t;
        for (const l of fileLoaded.values()) sumLoaded += l;
        if (sumTotal > 0) {
          const pct = Math.min(100, Math.round((sumLoaded / sumTotal) * 100));
          post({ v: PROTOCOL_VERSION, id, type: 'loadProgress', pct });
        }
      }
    },
  });
}

function buildCuesAndWords(
  chunks: readonly { timestamp: [number, number]; text: string }[],
  offsetSec: number,
  cueStartIndex: number
): { cues: Cue[]; words: Word[] } {
  const words: Word[] = [];
  const cues: Cue[] = [];

  let currentWords: Word[] = [];
  let cueIndex = cueStartIndex;

  const flush = (): void => {
    if (currentWords.length === 0) return;
    const first = currentWords[0];
    const last = currentWords[currentWords.length - 1];
    if (!first || !last) return;
    const text = currentWords.map((w) => w.text).join(' ').replace(/\s+/g, ' ').trim();
    if (text.length > 0) {
      const start = Math.max(0, first.start);
      const end = Math.max(start + 0.1, last.end);
      cues.push({
        id: `cue-${cueIndex++}`,
        start,
        end,
        text,
      });
    }
    currentWords = [];
  };

  for (const ch of chunks) {
    const rawText = ch.text.trim();
    if (rawText.length === 0) continue;
    const rawStart = Number.isFinite(ch.timestamp[0]) ? ch.timestamp[0] : 0;
    const rawEnd = Number.isFinite(ch.timestamp[1]) ? ch.timestamp[1] : rawStart + 0.2;
    const start = offsetSec + Math.max(0, rawStart);
    const end = offsetSec + Math.max(rawStart + 0.05, rawEnd);
    const word: Word = { text: rawText, start, end };
    words.push(word);

    const prev = currentWords[currentWords.length - 1];
    if (prev && start - prev.end > 0.7) {
      flush();
    }
    currentWords.push(word);

    const endsSentence = /[.!?…]$/.test(rawText);
    if (endsSentence || currentWords.length >= 12) {
      flush();
    }
  }
  flush();

  return { cues, words };
}

async function handleLoad(id: number, modelId: ModelId): Promise<void> {
  if (activePipeline && loadedModelId === modelId) {
    post({ v: PROTOCOL_VERSION, id, type: 'loaded', backend: activeBackend });
    return;
  }

  env.allowLocalModels = false;
  env.useBrowserCache = true;

  const repo = MODEL_REPO[modelId];
  const canWebGpu = self.name !== 'asr-wasm' && await hasWebGpuAdapter();

  if (canWebGpu) {
    try {
      activePipeline = await createAsrPipeline(repo, 'webgpu', id);
      activeBackend = 'webgpu';
      loadedModelId = modelId;
      post({ v: PROTOCOL_VERSION, id, type: 'loaded', backend: 'webgpu' });
      return;
    } catch {
      activePipeline = null;
    }
  }

  try {
    activePipeline = await createAsrPipeline(repo, 'wasm', id);
    activeBackend = 'wasm';
    loadedModelId = modelId;
    post({ v: PROTOCOL_VERSION, id, type: 'loaded', backend: 'wasm' });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const isNetwork = /fetch|network|failed to load|http/i.test(message);
    postError(id, isNetwork ? 'MODEL_NETWORK_FAILED' : 'MODEL_LOAD_FAILED', message);
  }
}

async function handleTranscribe(
  id: number,
  audio: Float32Array,
  language: string,
  wantWords: boolean
): Promise<void> {
  if (!activePipeline) {
    postError(id, 'MODEL_LOAD_FAILED', 'Model has not been loaded');
    return;
  }
  cancelled = false;
  const totalSec = audio.length / SAMPLE_RATE;
  const segmentSamples = SEGMENT_SEC * SAMPLE_RATE;
  let cueCounter = 1;

  for (let startSample = 0; startSample < audio.length; startSample += segmentSamples) {
    if (cancelled) {
      postError(id, 'TRANSCRIBE_CANCELLED', 'Cancelled');
      return;
    }
    const endSample = Math.min(audio.length, startSample + segmentSamples);
    const slice = audio.subarray(startSample, endSample);
    const offsetSec = startSample / SAMPLE_RATE;

    const raw = (await activePipeline(slice, {
      language,
      task: 'transcribe',
      return_timestamps: wantWords ? 'word' : true,
      chunk_length_s: 30,
      stride_length_s: 5,
    })) as AutomaticSpeechRecognitionOutput;

    if (cancelled) {
      postError(id, 'TRANSCRIBE_CANCELLED', 'Cancelled');
      return;
    }

    const chunks = raw.chunks ?? [];
    if (chunks.length > 0) {
      const built = buildCuesAndWords(chunks, offsetSec, cueCounter);
      cueCounter += built.cues.length;
      post({
        v: PROTOCOL_VERSION,
        id,
        type: 'chunk',
        cues: built.cues,
        ...(wantWords ? { words: built.words } : {}),
      });
    } else if (raw.text.trim().length > 0) {
      const endSec = endSample / SAMPLE_RATE;
      post({
        v: PROTOCOL_VERSION,
        id,
        type: 'chunk',
        cues: [
          {
            id: `cue-${cueCounter++}`,
            start: offsetSec,
            end: Math.max(offsetSec + 0.5, endSec),
            text: raw.text.trim(),
          },
        ],
      });
    }

    post({
      v: PROTOCOL_VERSION,
      id,
      type: 'progress',
      processedSec: endSample / SAMPLE_RATE,
      totalSec,
    });
  }

  post({ v: PROTOCOL_VERSION, id, type: 'done' });
}

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data;
  if (!msg || msg.v !== PROTOCOL_VERSION) {
    postError(0, 'TRANSCRIBE_FAILED', 'Invalid worker protocol version');
    return;
  }

  try {
    if (msg.type === 'cancel') {
      cancelled = true;
      return;
    }
    if (msg.type === 'load') {
      await handleLoad(msg.id, msg.modelId);
      return;
    }
    if (msg.type === 'transcribe') {
      await handleTranscribe(msg.id, msg.audio, msg.language, msg.wantWords);
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const isOom = /memory|allocation|oom/i.test(message);
    postError(msg.id, isOom ? 'OUT_OF_MEMORY' : 'TRANSCRIBE_FAILED', message);
  }
};
