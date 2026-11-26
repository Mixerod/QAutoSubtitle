# AGENTS.md — QAutoSubtitle (Subtitle Tool)

Điểm vào chung cho MỌI coding agent (Antigravity, Claude Code, Codex, Cursor). **Đọc hết file này trước khi thực hiện bất kỳ thao tác đọc/sửa code nào.**

Mục tiêu dự án: Công cụ tạo, chỉnh sửa, căn script và xuất phụ đề video chạy hoàn toàn trên trình duyệt (local-only, không backend), đóng gói thành **một file `dist/index.html` duy nhất**.

---

## 1. Nghi thức đầu phiên (bắt buộc)

1. Đọc `AGENTS.md` (file này).
2. Đọc toàn bộ `.agents/rules/` theo thứ tự số (`00` → `40`).
3. Đọc `docs/tasks/ROADMAP.md` và `.agents/memory/MEMORY.md` để biết milestone hiện tại và các quyết định/mâu thuẫn đã ghi nhận.
4. Trước khi sửa tầng nào, đọc phần tương ứng trong 3 tài liệu gốc:
   - Tính năng & milestone: `subtitle-tool-PLAN.md`
   - Kiến trúc, interface & quy trình: `subtitle-tool-ARCHITECTURE.md`
   - Giao diện, màu sắc, nhãn tiếng Việt: `subtitle-tool-DESIGN.md`
5. Khi làm việc với thư viện ngoài (`@huggingface/transformers`, `vite-plugin-singlefile`, `playwright`, `ffmpeg.wasm`): **đọc `.d.ts` và README trong `node_modules` trước khi viết code** (không đoán API theo trí nhớ).

---

## 2. Nguồn sự thật khi mâu thuẫn

`CODE (đã kiểm)` > `.agents/memory/MEMORY.md` > `docs/adr/` > `subtitle-tool-ARCHITECTURE.md` (về cấu trúc code) / `subtitle-tool-PLAN.md` (về tính năng) > `subtitle-tool-DESIGN.md` (về UI/UX).

---

## 3. Bất biến không được phá vỡ

1. **Tách lõi thuần (`src/core/`):** Không import DOM, `window`, `document`, `Worker`, `localStorage`, `IndexedDB`, `fetch`, `Math.random`, `Date.now`. Dữ liệu bất biến. Test thuần trên Node bằng Vitest.
2. **Phụ thuộc một chiều (5 tầng):** `app/ → ui/ → state/ → services/ → core/`. `ui/` **không** import trực tiếp `services/`. Module ngoài chỉ import qua `index.ts` của module đó. Không vòng lặp import.
3. **Interface là hợp đồng:** Mọi giao tiếp giữa tầng qua interface ở `subtitle-tool-ARCHITECTURE.md` §4 (`AppError`, `Cue`, `Word`, `Exporter`, `Aligner`, `Transcriber`, `WorkerRequest/Response`, `Action`). Không tự ý đổi signature khi chưa được duyệt.
4. **Local-only & Quyền riêng tư:** Không upload video, không backend, không analytics, không API key. Chỉ gọi mạng để tải model Hugging Face (và cache cục bộ).
5. **Bản quyền sạch:** Tuyệt đối **không copy code** từ `open-subs/opensubs` (AGPL-3.0). Chỉ tham khảo ý tưởng, tự viết lại từ đầu.
6. **UI tối giản, chỉ chế độ sáng:** Không gradient, không glow/glassmorphism, không emoji, không AI slop ("Powered by AI", "Thông minh"...). Nhãn tiếng Việt theo đúng bảng `subtitle-tool-DESIGN.md` §11.
7. **Quy ước code:** TypeScript `strict` + `noUncheckedIndexedAccess` + `exactOptionalPropertyTypes`. Cấm `any`. Không thêm comment vào code (trừ chú thích giấy phép). Biến/hàm tiếng Anh, chuỗi UI tiếng Việt có dấu.
8. **Không thêm dependency** ngoài danh sách đã chốt (`subtitle-tool-PLAN.md` §4 + devDeps ở `subtitle-tool-ARCHITECTURE.md` §10.7) khi chưa hỏi người dùng.
9. **Không tự commit / push git** trừ khi người dùng yêu cầu (`subtitle-tool-PLAN.md` §11).

---

## 4. Lộ trình & Quy trình

- Thực hiện tuần tự theo milestone **M0 → M5** (M6 tùy chọn). **Không chuyển sang milestone sau khi milestone trước chưa pass kiểm tra.**
- Mọi lỗi phát sinh hoặc góp ý sửa sai từ người dùng phải ghi vào `docs/kb/agent-errors.md`.
- Chi tiết cách giao tiếp, tiết kiệm token, bằng chứng báo cáo: `docs/kb/working-agreement.md`.
- Tự kiểm tra bắt buộc trước khi báo xong: `.agents/rules/40-self-check-and-guardrails.md`.
