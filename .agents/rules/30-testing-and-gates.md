# 30 — Testing & Verification Gates

## 1. Nguyên tắc kiểm thử

- **Test-first cho `src/core/`:** Viết unit test (Vitest) trước khi viết implementation cho `time`, `cues`, `history`, `export`, `align`, `style`.
- **Contract test cho `Transcriber`:** Cùng một bộ test chạy được trên cả `fakeTranscriber` và `whisperTransformers`.
- **Golden files:** `core/export/` so khớp output SRT/VTT/TXT (bao gồm UTF-8 BOM cho TXT và SRT) với file mẫu chuẩn.
- **Không test xanh giả:** Test cả case biên (cue rỗng, `end <= start`, tiếng Việt có dấu/bỏ dấu, file không có cue).

## 2. Cổng kiểm tra bắt buộc (trước khi báo hoàn thành milestone)

Tất cả các lệnh sau phải chạy và pass (khi đã scaffold project):

1. `npx tsc --noEmit` — 0 lỗi kiểu.
2. `npm run lint` — ESLint pass (kiểm tra `eslint-plugin-boundaries` cấm import chéo tầng, cấm `any`).
3. `npm test` (Vitest) — toàn bộ unit test của `core/` và `state/` pass.
4. Kiểm tra không có vòng lặp import (`madge --circular src/` hoặc `dependency-cruiser`).
5. `npm run test:e2e` (Playwright) — các luồng e2e trong `tests/e2e/` pass (từ M1 trở đi).
6. `npm run build` — tạo ra đúng một file `dist/index.html`, kiểm tra kích thước mục tiêu (< 2 MB chưa tính model), không có request ra ngoài ngoài Hugging Face Hub cho model.

## 3. Kiểm tra bổ sung theo loại thay đổi

- **M0 (Spike):** Báo cáo bảng số liệu thật (phiên bản `@huggingface/transformers`, model, backend WebGPU/WASM, thời gian xử lý clip 1 phút, có `word-level` timestamp hay không, cơ chế cache).
- **UI (M1–M5):** Kiểm tra bàn phím (Tab, Space, ←/→, `[`/`]`, Ctrl+Z/Y, Esc đóng dialog, `?`), kiểm tra bố cục ở `1280px`, `960px`, `390px`, chụp ảnh màn hình các trạng thái chính (Trống, Đang xử lý, Lỗi, Thành công).
- **Hiệu năng & Bộ nhớ:** Đo đỉnh RAM trong Chrome DevTools với clip 10 phút và 30 phút; xác minh virtual list hoạt động mượt nếu > 300 cue.
