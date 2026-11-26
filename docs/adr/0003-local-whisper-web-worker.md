# ADR-0003: Local-Only Whisper ASR in Web Worker

- **Trạng thái:** Accepted
- **Nguồn:** `subtitle-tool-PLAN.md` §1, §3 F2–F3, §11; `subtitle-tool-ARCHITECTURE.md` §4.5, §4.6, §10b

## Quyết định
- Nhận dạng giọng nói chạy hoàn toàn trên máy người dùng bằng `@huggingface/transformers` (ONNX `Xenova/whisper-*`) với WebGPU (ưu tiên) và WASM (dự phòng).
- Thực thi trong Web Worker riêng (`services/asr/worker.ts`), truyền audio `Float32Array` 16 kHz mono qua `Transferable` để tránh nhân đôi bộ nhớ.
- Không upload video, không backend, không API key. Không copy code từ `open-subs/opensubs` (AGPL-3.0).

## Lý do
Đảm bảo quyền riêng tư tuyệt đối cho video người dùng, không tốn chi phí server, không chặn luồng UI (>50 ms budget).
