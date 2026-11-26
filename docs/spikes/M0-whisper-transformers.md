# M0 Spike: `@huggingface/transformers` + Whisper trong Web Worker

- **Ngày thực hiện:** 2026-11-26
- **Phiên bản `@huggingface/transformers`:** `3.8.1` (xác minh từ `node_modules/@huggingface/transformers/package.json` và `types/pipelines.d.ts`, `types/env.d.ts`)
- **Trình duyệt kiểm thử:** Playwright Chromium `159.0.8154.6` (Windows headless)
- **File audio mẫu:** `tests/fixtures/ted_60.wav` (60 giây tiếng Anh, `11,520,078` bytes)

## 1. Kết quả đo thực tế (`Xenova/whisper-tiny`, `device: 'wasm'`, `dtype: 'q8'`)

| Chỉ số | Kết quả đo |
|---|---|
| Decode + Resample 16 kHz mono (`OfflineAudioContext`) | `1,795 ms` (`960,000` samples) |
| Transferable `postMessage(..., [pcm.buffer])` | `pcm.length` về `0` sau transfer (không copy bộ nhớ) |
| Tải model lần đầu (cold load + download) | `15,434 ms` |
| Tải model lần hai (warm load từ Cache API) | `890 ms` |
| Cache API key | `transformers-cache` (`env.useBrowserCache = true`) |
| Thời gian nhận dạng clip 60s | `39,359 ms` |
| Tham số truyền vào | `{ language: 'english', task: 'transcribe', return_timestamps: 'word', chunk_length_s: 30, stride_length_s: 5 }` |
| Hỗ trợ `word-level` timestamp | **Có** — trả về `494` word chunks (`{ text, timestamp: [start, end] }`) |

## 2. Dung lượng thật của `Xenova/whisper-tiny` (`dtype: 'q8'`)

| File | Kích thước (bytes) |
|---|---|
| `onnx/decoder_model_merged_quantized.onnx` | `30,727,765` (~29.3 MiB) |
| `onnx/encoder_model_quantized.onnx` | `10,124,910` (~9.66 MiB) |
| `tokenizer.json` | `2,480,466` (~2.37 MiB) |
| `tokenizer_config.json` | `282,683` (~276 KiB) |
| `generation_config.json` | `3,716` |
| `config.json` | `2,248` |
| `preprocessor_config.json` | `339` |
| **Tổng cộng** | **`43,622,127` bytes (~41.6 MiB / 43.6 MB)** |

## 3. Lưu ý & Điểm chưa xác minh

- **WebGPU trong headless Chromium:** Khi chạy `--enable-unsafe-webgpu` với `dtype: 'fp32'`, ONNX Runtime bị treo sau cảnh báo `VerifyEachNodeIsAssignedToAnEp` (180s không phản hồi). Cần kiểm tra WebGPU trên trình duyệt desktop có cửa sổ thật (Chrome/Edge) ở M1/M4, và luôn giữ cơ chế fallback tự động sang `wasm` + `q8` nếu WebGPU lỗi hoặc không có adapter.
- **Dung lượng `whisper-base` và `whisper-small`:** Chưa tải trực tiếp trong M0; sẽ đo khi tích hợp chọn model ở M1.
- **Streaming từng chunk:** `@huggingface/transformers` 3.8.1 hỗ trợ `return_timestamps: 'word'`. Trong M1 cần kiểm tra callback/streamer hoặc chia đoạn audio nếu muốn cập nhật UI dần cho clip dài > 30s.
