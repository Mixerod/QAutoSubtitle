# ADR-0001: Pure Core & 5-Layer Architecture

- **Trạng thái:** Accepted
- **Nguồn:** `subtitle-tool-ARCHITECTURE.md` §1, §2, §4

## Quyết định
Chia source code thành 5 tầng phụ thuộc một chiều: `app/ → ui/ → state/ → services/ → core/`.
- `src/core/` thuần 100%: không import DOM, Web API (`window`, `Worker`, `localStorage`, `indexedDB`, `fetch`), không `Math.random()`, không `Date.now()`. Dữ liệu bất biến.
- Giao tiếp giữa các tầng đi qua interface hợp đồng cố định (`AppError`, `Cue`, `Word`, `Exporter`, `Aligner`, `Transcriber`, `WorkerRequest/Response`, `Action`) và chỉ import qua `index.ts` của từng module.

## Lý do
Cho phép unit test toàn bộ logic thời gian, cue, undo/redo, export, align và contrast trên Node bằng Vitest mà không cần trình duyệt, đồng thời dễ thay thế implementation (ví dụ thay `wordAligner` bằng forced alignment ở Phase 5).
