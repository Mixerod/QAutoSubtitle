# M6 Spike: Đốt phụ đề cứng vào MP4 bằng `ffmpeg.wasm`

- **Ngày thực hiện:** 2026-11-26
- **Phiên bản thư viện:** `@ffmpeg/ffmpeg@0.12.15`, `@ffmpeg/util@0.12.2`, `@ffmpeg/core@0.12.10` (single-thread ESM)
- **Trình duyệt kiểm thử:** Playwright Chromium (Windows headless)
- **Video mẫu:** `tests/fixtures/gestalt_language_english.mp4` (`720x1280`, H.264 High, 30 fps, AAC 44.1 kHz stereo, thời lượng `43.26s`, kích thước `6,992,872` bytes)

## 1. Khả năng hỗ trợ của `@ffmpeg/core@0.12.10`

- **Filter `ass` và `subtitles` (`libass`):** **Có sẵn** trong build chính thức (`--enable-libass --enable-libfreetype --enable-libfribidi`, kèm HarfBuzz-ng 5.2.0).
- **Encoder video/audio:** **Có sẵn** `libx264` (`--enable-gpl --enable-libx264`), `aac`.
- **SIMD:** Build đã bật `-msimd128`.
- **COOP/COEP & GitHub Pages:** Bản single-thread `@ffmpeg/core@0.12.10` **không** dùng `SharedArrayBuffer`, nên **không** yêu cầu header `Cross-Origin-Opener-Policy` / `Cross-Origin-Embedder-Policy`. Hoạt động bình thường trên GitHub Pages và các host tĩnh.
- **Đóng gói `dist/index.html` single-file:**
  - `ffmpeg-core.js` (`111,804` bytes) và `ffmpeg-core.wasm` (`32,232,419` bytes / ~30.74 MiB) tải lúc runtime qua `fetch` + Cache API và chuyển thành `Blob` URL (`coreURL`, `wasmURL`), không nhúng vào `dist/index.html` nên không làm phình kích thước file HTML.
  - Worker nội bộ của `@ffmpeg/ffmpeg` (`worker.js`) cần truyền qua `classWorkerURL` (import dạng `?worker&inline` trong Vite) để hoạt động ổn định khi build single-file.
- **Font chữ & Tiếng Việt có dấu:**
  - WASM không có font hệ thống (`can't find selected font provider`). Phải ghi ít nhất 1 file font TTF/OTF hỗ trợ Latin + Tiếng Việt (ví dụ `NotoSans-Regular.ttf` / `NotoSans-Bold.ttf`) vào `/fonts` trong MEMFS và truyền `ass=sub.ass:fontsdir=/fonts`.
  - Đã kiểm tra xuất frame PNG tại `t=2.0s` và `t=6.0s`: chữ vàng, hộp nền bán trong suốt (`BorderStyle=3`), căn đáy và tiếng Việt có dấu (`Tiếng Việt có dấu: Xin chào!`) hiển thị sắc nét, đúng vị trí.

## 2. Kết quả đo trên `tests/fixtures/gestalt_language_english.mp4` (43.26s, 720x1280)

| Thông số | `-preset ultrafast -crf 23` | `-preset veryfast -crf 24` |
|---|---|---|
| Tải `ffmpeg-core.js` + `ffmpeg-core.wasm` (lần đầu từ unpkg) | `6,598 ms` | (đã tải lại: 32.34 MB tổng) |
| Khởi tạo `ffmpeg.load()` | `168 ms` | — |
| Thời gian đốt toàn bộ clip 43.26s | **`31,277 ms`** (~1.38x realtime) | **`83,737 ms`** (~0.52x realtime) |
| Kích thước file MP4 đầu ra | `16,896,780` bytes (~16.9 MB) | `5,838,870` bytes (~5.84 MB) |
| Đỉnh RAM (delta WorkingSet64 toàn tiến trình Chromium) | — | **`+156.7 MB`** |
| Phát lại trên `<video>` | Hợp lệ (`43.256s`, `720x1280`, giữ nguyên audio AAC `-c:a copy`) | Hợp lệ |

## 3. Quyết định kỹ thuật cho M6

1. Dùng **`-preset ultrafast -crf 23`** (hoặc `veryfast` tùy chọn, mặc định `ultrafast` để tốc độ nhanh ~1.4x realtime trên trình duyệt, tránh người dùng chờ quá lâu).
2. Giữ nguyên luồng âm thanh (`-c:a copy`) để không tốn CPU mã hóa lại audio.
3. Chuyển `StyleConfig` sang file **ASS** (`src/core/export/ass.ts`) vì `libass` hỗ trợ đầy đủ font, cỡ chữ theo `PlayResX`/`PlayResY`, đậm/nghiêng, màu chữ (`PrimaryColour`), viền (`OutlineColour`, `Outline`), hộp nền (`BorderStyle=3`, `BackColour`), bóng (`Shadow`), căn lề & vị trí (`Alignment`, `MarginV`).
4. Cache `ffmpeg-core.js`, `ffmpeg-core.wasm` và font `NotoSans` trong Cache API (`qautosubtitle-ffmpeg-v1`) để các lần đốt sau không phải tải lại ~32 MB.
5. Bắt buộc hiển thị cảnh báo: `"Video sẽ được mã hóa lại, chất lượng có thể thay đổi"` trong UI trước khi đốt.
