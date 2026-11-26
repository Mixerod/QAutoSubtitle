# ROADMAP — QAutoSubtitle

Theo dõi tiến độ theo thứ tự bắt buộc **M0 → M5** (M6 tùy chọn). Không chuyển sang milestone sau nếu milestone trước chưa pass đủ cổng kiểm tra.

## Trạng thái tổng quan

| Milestone | Phạm vi | Trạng thái | Tiêu chí kiểm tra chính |
|---|---|---|---|
| **Setup** | Git, `.agents/rules/`, `docs/`, `AGENTS.md`, `MEMORY.md` | ✅ Hoàn tất | Đầy đủ rule, KB, ADR, roadmap |
| **M0 (Spike)** | Thử nghiệm `@huggingface/transformers` + Web Worker trên clip 1 phút | ✅ Hoàn tất | Đã đo `whisper-tiny` WASM (`q8`): 43.6 MB, warm 890ms, transcribe 60s = 39.4s, có `word-level` timestamp (`docs/spikes/M0-whisper-transformers.md`) |
| **M1** | Scaffold project + `core/` nền tảng + `state/` + `services/asr` + `services/audio` + UI chính (`Toolbar`, `VideoPanel`, `CueTable`, `StatusBar`, `Dialog`) | ✅ Hoàn tất | `verify` (tsc, eslint, 21 vitest, madge 46 files 0 circular), Playwright E2E pass (`1280/960/390px`) |
| **M2** | `core/style/*`, `SubtitleOverlay`, `StylePanel`, `services/storage/*` (autosave có dọn dẹp) | ✅ Hoàn tất | `verify` (29 Vitest pass, 0 circular), Playwright `m2.spec.ts` pass (preset, contrast warning, toggle, IndexedDB restore) |
| **M3** | `core/export/*` (TXT plain, TXT timed, SRT, VTT), `ExportPanel` | ✅ Hoàn tất | `verify` (32 Vitest pass, 0 circular), Playwright `m3.spec.ts` pass (SRT BOM download, empty disabled state) |
| **M4** | `vite.config.ts` (`base: './'`, `vite-plugin-singlefile`) + `.github/workflows/deploy.yml` | ✅ Hoàn tất | `dist/index.html` (`56.67 kB`), `dist/worker-*.js` (`58.46 MB` — dùng cho GitHub Pages) |
| **M5** | `core/align/*` (`normalize`, `needleman` TypedArray, `wordAligner`), `AlignPanel`, `align/*` actions | ✅ Hoàn tất | `verify` (37 Vitest pass, 0 circular), Playwright `m5.spec.ts` pass |
| **M6 (Tùy chọn)** | F9 Đốt phụ đề vào MP4 (`ffmpeg.wasm`) + xác nhận chống mất transcript khi bấm lại Nhận dạng | ✅ Hoàn tất | Spike `docs/spikes/M6-ffmpeg-burn.md` pass (`libass`, `31.3s` trên clip `43.26s`, `+156.7 MB` RAM); `verify` (48 Vitest, 0 circular), 9 Playwright E2E pass, `dist/index.html` build sạch |

## Việc cần làm ngay tiếp theo
1. Commit và push toàn bộ code lên repo public `https://github.com/Mixerod/QAutoSubtitle` (khi người dùng yêu cầu) để kích hoạt GitHub Pages deploy tự động.
2. Audit hiệu năng sau M5 đã chạy 45 unit test, 7 E2E và build. Xem `docs/spikes/performance-audit.md` cho phạm vi đã đo.
