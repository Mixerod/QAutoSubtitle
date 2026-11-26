# ADR-0005: Performance, Concurrency, Queues & Optimal Algorithms

- **Trạng thái:** Accepted
- **Ngày:** 2026-11-26
- **Nguồn:** Yêu cầu tối ưu thuật toán, hàng đợi, lập lịch và luồng song song từ chủ dự án.

## Quyết định

### 1. Thuật toán tối ưu cho tầng lõi (`src/core/`)
- **Tìm cue theo thời gian (`core/cues/search.ts`):** Binary search **O(log n)** trên mảng `cues` đã sắp xếp tăng dần theo `start`.
- **Căn script (`core/align/`):**
  - Không dùng bảng DP 2D bằng mảng JS lồng nhau (tốn RAM và chậm GC).
  - Dùng **TypedArray (`Int32Array` / `Uint8Array`)** kết hợp **Anchor-splitting** (tách đoạn tại các cụm từ khớp duy nhất) + **Banded Needleman-Wunsch / Hirschberg** (giảm không gian từ O(m·n) xuống **O(min(m, n))** hoặc **O(n·W)**).
  - Chuẩn hóa NFC + bỏ dấu dùng bảng tra/regex biên dịch sẵn một lần (module-level constant).
- **Lịch sử Undo/Redo (`core/cues/history.ts`):** Structural sharing trên snapshot bất biến (tối đa 50 bước), chỉ thay tham chiếu cue bị sửa, không deep-clone toàn bộ danh sách.

### 2. Hàng đợi (Queue) — Tuần tự hóa tác vụ tranh chấp tài nguyên
- **ASR Job Queue (`services/asr/`):** Tại một thời điểm chỉ chạy **tối đa 1 pipeline Whisper** (WebGPU/WASM tốn nhiều VRAM/RAM). Yêu cầu mới hủy yêu cầu cũ (`cancel()` / terminate worker khi cần) theo cơ chế latest-wins để tránh OOM.
- **Storage Write Queue (`services/storage/`):** Các thao tác ghi IndexedDB được gom nhóm (coalesce) và xếp hàng tuần tự, chỉ ghi trạng thái mới nhất sau debounce 500 ms để tránh race condition.

### 3. Lập lịch (Scheduling) — Không chặn luồng UI (>50 ms)
- **Subtitle Overlay:** Vòng lặp `requestAnimationFrame` **chỉ chạy khi video đang phát** (`play` → bật RAF, `pause`/`ended` → dừng RAF ngay), kèm dirty-check theo `cue.id` để chỉ cập nhật DOM khi cue thực sự đổi (< 1 ms/frame).
- **Autosave & Dọn dẹp Storage:** Ghi IndexedDB và dọn dữ liệu cũ (retention/LRU cleanup) được đẩy vào `requestIdleCallback` (có fallback `setTimeout`), không tranh chấp khung hình khi người dùng đang gõ hoặc cuộn.
- **Virtual List (`CueTable`):** Tự động kích hoạt khi `cues.length > 300` để giữ số node DOM ở mức O(1).

### 4. Luồng song song (Parallelism)
- **Main Thread ↔ ASR Worker:** Decode/resample audio (`Float32Array` 16 kHz) chuyển sang Worker bằng `Transferable` (`postMessage(msg, [audio.buffer])`) để không nhân đôi bộ nhớ; UI chỉnh sửa/xem video vẫn chạy song song mượt mà.
- **Preload song song:** Khi người dùng mở video và chọn model, việc đọc metadata `<video>` và nạp/kiểm tra cache model trong ASR Worker có thể chạy song song.
- **Align Worker (khi script lớn):** Nếu `scriptTokens.length * wordTokens.length > 50_000`, đẩy phép căn chuỗi vào Web Worker để đảm bảo luồng UI không bao giờ vượt ngưỡng 50 ms.
