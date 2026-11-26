import type { ErrorCode } from '../core';

export interface ErrorDisplay {
  readonly text: string;
  readonly actionLabel?: string;
}

const ERROR_MAP: Record<ErrorCode, ErrorDisplay> = {
  VIDEO_UNREADABLE: {
    text: 'Không mở được video này. Thử file mp4 khác',
    actionLabel: 'Mở video',
  },
  AUDIO_DECODE_FAILED: {
    text: 'Không đọc được audio. Thử file mp4 H.264',
    actionLabel: 'Mở video',
  },
  MODEL_LOAD_FAILED: {
    text: 'Không tải được mô hình. Thử lại hoặc đổi mô hình',
    actionLabel: 'Thử lại',
  },
  MODEL_NETWORK_FAILED: {
    text: 'Mất kết nối khi tải mô hình. Kiểm tra mạng và thử lại',
    actionLabel: 'Thử lại',
  },
  WEBGPU_UNAVAILABLE: {
    text: 'Đang chạy WASM, tốc độ sẽ chậm hơn',
  },
  OUT_OF_MEMORY: {
    text: 'Clip quá dài với máy này. Thử mô hình nhỏ hơn',
    actionLabel: 'Thử lại',
  },
  TRANSCRIBE_FAILED: {
    text: 'Nhận dạng thất bại. Thử lại hoặc đổi mô hình',
    actionLabel: 'Thử lại',
  },
  TRANSCRIBE_CANCELLED: {
    text: 'Đã hủy nhận dạng',
  },
  CUE_INVALID: {
    text: 'Thời gian kết thúc phải lớn hơn bắt đầu',
  },
  ALIGN_NO_WORDS: {
    text: 'Không có từ nào để căn. Nhận dạng trước',
  },
  STORAGE_UNAVAILABLE: {
    text: 'Không thể lưu cục bộ trên trình duyệt này',
  },
  FFMPEG_LOAD_FAILED: {
    text: 'Không tải được bộ mã hóa video. Kiểm tra mạng và thử lại',
  },
  BURN_FAILED: {
    text: 'Không xuất được video MP4. Thử lại với file ngắn hơn',
  },
  BURN_CANCELLED: {
    text: 'Đã hủy xuất video MP4',
  },
};

export function getErrorDisplay(code: ErrorCode): ErrorDisplay {
  return ERROR_MAP[code];
}
