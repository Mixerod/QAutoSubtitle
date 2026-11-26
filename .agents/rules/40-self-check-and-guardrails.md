# 40 — Self-Check & Guardrails

## 1. Những điều TUYỆT ĐỐI CẤM

- Sửa `eslint.config.js` hoặc thêm `eslint-disable` để lách quy tắc ranh giới tầng hay `no-explicit-any`.
- Bỏ qua hoặc làm yếu test (`.skip`, `.todo`, xóa assertion) để build xanh.
- Tự ý thêm npm dependency ngoài danh sách đã duyệt mà chưa hỏi người dùng.
- Tự ý đổi interface hợp đồng ở `subtitle-tool-ARCHITECTURE.md` §4.
- Copy code từ `open-subs/opensubs` (AGPL-3.0) hoặc bất kỳ repo AGPL/GPL nào.
- Dùng API của `@huggingface/transformers`, `ffmpeg.wasm`, `Playwright` dựa trên trí nhớ mà chưa đọc `.d.ts` trong `node_modules`.
- Báo "xong" khi chưa chạy lệnh kiểm tra, hoặc che giấu lỗi/giả định chưa xác minh.
- Tự ý `git commit` hoặc `git push` khi chưa được yêu cầu.

## 2. Giao thức khi gặp chỗ mơ hồ hoặc bị chặn

1. **Không đoán âm thầm.** Nếu gặp hành vi chưa xác minh (tham số Whisper, hỗ trợ WebGPU/WASM trên trình duyệt cụ thể, `decodeAudioData` trên Safari/Firefox), viết spike nhỏ hoặc ghi rõ vào mục **"Chưa xác minh"** kèm cách kiểm tra.
2. Nếu mâu thuẫn giữa `PLAN.md` và `ARCHITECTURE.md`: cấu trúc code theo `ARCHITECTURE.md`, tính năng theo `PLAN.md`, và ghi chú vào `.agents/memory/MEMORY.md`.
3. Nếu gặp quyết định cần người dùng chốt (ví dụ §14 `PLAN.md` hoặc ngoài phạm vi): dừng phần bị chặn, hỏi ngắn gọn tối đa 4 câu kèm phương án khuyến nghị.

## 3. Checklist tự kiểm tra trước khi báo xong

Trước khi trả lời hoàn thành bất kỳ đầu việc nào, xác nhận:
- [ ] Đã chạy đủ các cổng kiểm tra ở `.agents/rules/30-testing-and-gates.md` và dán output thật.
- [ ] Đã kiểm tra `git diff` / `git status`: không xóa nhầm code/test, không chạm file ngoài milestone.
- [ ] Không có comment trong code, không có `any`, không có emoji/AI slop trong UI.
- [ ] Đã cập nhật `docs/tasks/ROADMAP.md` và `.agents/memory/MEMORY.md` (nếu có thay đổi trạng thái/quyết định).
- [ ] Nếu có lỗi agent hoặc góp ý của người dùng trong phiên: đã ghi vào `docs/kb/agent-errors.md`.
