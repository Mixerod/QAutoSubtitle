# Spikes kỹ thuật — QAutoSubtitle

Thư mục lưu kết quả đo đạc và xác minh thực tế trước khi triển khai chính thức. Không giữ code spike trong nhánh chính.

## Danh sách spike cần thực hiện
- `M0-whisper-transformers.md` (Bắt buộc trước M1): Xác minh phiên bản `@huggingface/transformers`, tham số ngôn ngữ `'vietnamese'`, `return_timestamps` (chunk vs word-level), WebGPU vs WASM, cơ chế cache, dung lượng thật của `whisper-tiny`/`base`/`small`, và thời gian xử lý clip tiếng Việt 1 phút.
- `M6-ffmpeg-wasm.md` (Tùy chọn Phase 4): Chỉ thực hiện nếu làm F9 (đốt phụ đề vào mp4).
