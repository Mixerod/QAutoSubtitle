export type ErrorCode =
  | 'VIDEO_UNREADABLE'
  | 'AUDIO_DECODE_FAILED'
  | 'MODEL_LOAD_FAILED'
  | 'MODEL_NETWORK_FAILED'
  | 'WEBGPU_UNAVAILABLE'
  | 'OUT_OF_MEMORY'
  | 'TRANSCRIBE_FAILED'
  | 'TRANSCRIBE_CANCELLED'
  | 'CUE_INVALID'
  | 'ALIGN_NO_WORDS'
  | 'STORAGE_UNAVAILABLE'
  | 'FFMPEG_LOAD_FAILED'
  | 'BURN_FAILED'
  | 'BURN_CANCELLED';

export class AppError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,
    override readonly cause?: unknown
  ) {
    super(message);
    this.name = 'AppError';
  }
}
