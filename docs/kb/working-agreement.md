# Cách làm việc với Agent — QAutoSubtitle

Áp dụng cho mọi agent (Antigravity, Claude Code, Codex, Cursor, subagent).

## 1. Giao tiếp & Bằng chứng

1. **Báo "xong" kèm bằng chứng:** dán output thật của lệnh kiểm tra (`tsc`, `eslint`, `vitest`, `playwright`, `build`), kích thước file, hoặc ảnh chụp màn hình. Chưa chạy thì ghi rõ **"chưa thử"**.
2. **Mức chắc chắn:** Với kết luận kỹ thuật quan trọng, ghi rõ: **đã kiểm** (đã chạy/đọc `.d.ts`) / **suy luận** / **đoán**.
3. **Cầu toàn về độ đúng, tối thiểu về phạm vi:** Rà hết edge case và xử lý lỗi, nhưng không tự thêm tính năng ngoài milestone. Ý tưởng ngoài phạm vi thì đề xuất, không tự code.
4. **Phản biện một lần:** Nếu thấy hướng của người dùng có rủi ro, nêu một lần kèm lý do và phương án thay thế; nếu người dùng giữ nguyên, thực hiện theo và ghi vào `.agents/memory/MEMORY.md` hoặc ADR.
5. **Trả lời bằng tiếng Việt.**

## 2. Đặt câu hỏi khi còn mở

- Không hỏi câu mở chung chung. Đề xuất phương án khuyến nghị kèm lý do, tối đa 4 câu mỗi đợt.
- Câu trả lời đã chốt phải ghi lại vào `.agents/memory/MEMORY.md` hoặc ADR; câu trả lời chỉ nằm trong chat coi như chưa chốt.

## 3. Mẫu prompt giao việc cho subagent / agent khác

Prompt phải đứng độc lập (agent nhận không thấy lịch sử chat này):

```markdown
## Mục tiêu
<làm gì, thuộc milestone nào, vì sao>
## Ngữ cảnh
<đọc AGENTS.md + file liên quan>
## Ràng buộc
<bất biến tầng/interface, phạm vi file được sửa, việc KHÔNG được làm>
## Tiêu chí hoàn thành
<lệnh kiểm tra cụ thể và kết quả mong đợi>
## Khi gặp chỗ mơ hồ
<dừng và hỏi | ghi vào mục Chưa xác minh và không đoán API>
## Kết quả trả về
<danh sách file đổi, output lệnh thật, số liệu đo, câu hỏi còn mở>
```

## 4. Tiết kiệm token

- Dùng `rg` / `codegraph` (sau khi index `src/`) để định vị đúng symbol/file trước khi đọc; chỉ đọc đoạn cần thiết.
- Không đọc lại file không đổi. Với output test/lint xanh, chỉ tóm tắt dòng tổng; chỉ mở chi tiết phần lỗi.
- Không sinh subagent tràn lan cho việc đọc/tìm kiếm đơn giản.

## 5. Cuối phiên

Cập nhật `docs/tasks/ROADMAP.md`, `.agents/memory/MEMORY.md`, và `docs/kb/agent-errors.md` (nếu có lỗi hoặc góp ý từ người dùng).
