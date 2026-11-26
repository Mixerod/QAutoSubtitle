# Knowledge Base — QAutoSubtitle

Chỉ mục tài liệu và quy chuẩn của dự án.

## Tài liệu đặc tả gốc
- [subtitle-tool-PLAN.md](../subtitle-tool-PLAN.md) — Mục tiêu, tính năng F1–F9, tech stack, milestone M0–M6, kiểm thử, bàn giao.
- [subtitle-tool-ARCHITECTURE.md](../subtitle-tool-ARCHITECTURE.md) — Kiến trúc 5 tầng, cấu trúc thư mục, interface hợp đồng, xử lý lỗi, quy trình agent, cache/bộ nhớ.
- [subtitle-tool-DESIGN.md](../subtitle-tool-DESIGN.md) — Nguyên tắc UI/UX, anti-patterns, bảng màu light-only, typography, layout, nhãn tiếng Việt chuẩn.

## Quy chuẩn & Vận hành Agent
- [AGENTS.md](../AGENTS.md) — Điểm vào chung cho mọi agent.
- [.agents/rules/](../.agents/rules/) — Bộ rule bắt buộc (`00` → `40`).
- [.agents/memory/MEMORY.md](../.agents/memory/MEMORY.md) — Trạng thái vận hành hiện tại, điểm mâu thuẫn đã chốt/cần hỏi.
- [working-agreement.md](kb/working-agreement.md) — Cách giao tiếp, bằng chứng, tiết kiệm token, mẫu prompt giao việc.
- [agent-errors.md](kb/agent-errors.md) — Nhật ký lỗi & cách làm hiệu quả (học liên tục).

## Theo dõi tiến độ & Kiểm chứng
- [ROADMAP.md](tasks/ROADMAP.md) — Trạng thái M0–M6 và tiêu chí chấp nhận.
- [docs/spikes/](spikes/README.md) — Báo cáo spike kỹ thuật (bắt đầu từ M0 Transformers.js).

## Quyết định kiến trúc (ADR)
- [ADR-0001: Pure Core & Layered Architecture](adr/0001-pure-core-layered-architecture.md)
- [ADR-0002: Single-File HTML Build Without UI Framework](adr/0002-single-file-no-framework.md)
- [ADR-0003: Local-Only Whisper ASR in Web Worker](adr/0003-local-whisper-web-worker.md)
- [ADR-0004: Light-Only Functional UI & Vietnamese Copy](adr/0004-light-only-functional-ui.md)
- [ADR-0005: Performance, Concurrency, Queues & Optimal Algorithms](adr/0005-performance-concurrency-algorithms.md)
