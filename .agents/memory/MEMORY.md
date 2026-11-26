# MEMORY.md — QAutoSubtitle

Trạng thái vận hành hiện tại của dự án. Đọc đầu mỗi phiên cùng `AGENTS.md`.

## 1. Trạng thái hiện tại
- **Giai đoạn:** Đã hoàn tất **M0 → M6** (đầy đủ tính năng v1 + đốt phụ đề cứng MP4 bằng `ffmpeg.wasm` + xác nhận chống ghi đè khi bấm lại `Nhận dạng` + GitHub Pages CI workflow). Chưa commit/push lên `https://github.com/Mixerod/QAutoSubtitle`.
- **Môi trường máy hiện tại (đã kiểm 2026-11-26):**
  - OS: Windows
  - Node: `v24.15.0`
  - npm: `11.12.1` (`PLAN.md` §4 chọn `npm` mặc định)
  - `codegraph`: `1.0.1` (chạy `codegraph init` sau khi có `src/`).

## 2. Đối chiếu các câu hỏi mở trong `subtitle-tool-PLAN.md` §14
1. **Word-alignment (F8) vs Forced alignment:** Đã chốt trong `ARCHITECTURE.md` §4.4 & `PLAN.md` §1 — v1 dùng `wordAligner` (Needleman-Wunsch theo từ), sau này thêm forced alignment qua interface `Aligner` (Phase 5).
2. **Máy tính vs Điện thoại:** Đã chốt trong `DESIGN.md` §15 — Máy tính là chính (1280px+), điện thoại là đáp ứng thứ cấp (<960px).
3. **Ngôn ngữ giao diện:** Đã chốt trong `DESIGN.md` §15 — Chỉ tiếng Việt.

## 3. Điểm mâu thuẫn giữa 3 tài liệu gốc (cần lưu ý)
1. **Light-only vs Dark mode trong checklist:**
   - `DESIGN.md` §3, §15 và `ARCHITECTURE.md` §6 quy định **chỉ có giao diện sáng (light-only)**, không có chế độ tối.
   - Tuy nhiên `DESIGN.md` §14 (dòng 268) có câu "ở cả hai chế độ sáng và tối" và `ARCHITECTURE.md` §3 (dòng 139) ghi `theme.css # ... hỗ trợ dark/light`.
   - **Quy tắc áp dụng:** Theo `DESIGN.md` §3 & §15 — **chỉ làm giao diện sáng**, bỏ qua dark mode.
2. **Lưu transcript tự động (IndexedDB) + Chính sách dọn dẹp:**
   - **Đã chốt (2026-11-26):** Giữ autosave cue + style vào IndexedDB (debounce 500 ms, hiển thị `"Đã lưu lúc {HH:MM}"`), **kèm cơ chế dọn dẹp để không đầy máy người dùng**:
     - Chỉ giữ tối đa 1 phiên làm việc gần nhất (hoặc giới hạn LRU/TTL chặt chẽ, ghi đè theo project hiện tại thay vì tích lũy vô hạn).
     - Không lưu file video/audio thô hay `Float32Array` vào IndexedDB (chỉ lưu `Cue[]` + `StyleConfig` nhẹ).
     - Cung cấp nút xóa dữ liệu cục bộ ("Xóa dữ liệu đã lưu" / "Xóa model đã tải") trong giao diện.
3. **Dữ liệu kiểm thử (`tests/fixtures/`):**
   - `PLAN.md` §10 ghi 3 clip tiếng Việt, nhưng người dùng xác nhận **đa số clip thực tế là tiếng Anh**. Có thể dùng clip tiếng Anh (1 phút, 10 phút, 30 phút) để benchmark M0/M1/M5, vẫn giữ test tiếng Việt có dấu cho font/export/align.

## 4. Quyết định bổ sung từ người dùng
- **Ngôn ngữ ASR (2026-11-26):** Bỏ tùy chọn "Tự nhận diện" (autodetect) trong dropdown ngôn ngữ (ghi đè `PLAN.md` §3 F2). Bắt buộc người dùng chọn ngôn ngữ cụ thể (mặc định **Tiếng Anh**, hỗ trợ Tiếng Việt và các ngôn ngữ khác) và luôn truyền mã ngôn ngữ cố định vào Whisper. Lý do: đa số clip là tiếng Anh và chọn cứng ngôn ngữ giúp Whisper ổn định hơn autodetect.
- **Thuật toán, Queue, Schedule & Song song (2026-11-26):** Ghi chi tiết tại `docs/adr/0005-performance-concurrency-algorithms.md` (TypedArray + Anchor/Banded/Hirschberg cho align, ASR single-flight queue, Storage coalesce queue, RAF chỉ chạy khi video play, `requestIdleCallback` cho autosave/cleanup, Transferable cho audio buffer, Align Worker cho script lớn).
- **Phân phối & Hosting (2026-11-26):** Tạo repo GitHub **public** để dễ chia sẻ + deploy GitHub Pages / single `dist/index.html`. **Không đóng gói `.exe`** vì dễ bị Windows SmartScreen/Defender chặn.
– Audit hiệu năng sau M5 có benchmark Chromium, số liệu decode và ma trận viewport trong `docs/spikes/performance-audit.md`. Align lớn chạy trong worker với chia đôi traceback chính xác.
