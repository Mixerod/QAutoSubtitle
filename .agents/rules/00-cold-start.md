# 00 — Cold Start (Nghi thức đầu phiên)

**Áp dụng cho mọi phiên làm việc, mọi tác vụ, không có ngoại lệ.**

## Vì sao rule này tồn tại

Dự án có các bất biến kiến trúc nghiêm ngặt (tách lõi thuần `core/`, ranh giới 5 tầng, đóng gói single-file HTML, UI anti-slop và bảng nhãn cố định, API WebGPU/WASM của Transformers.js dễ sai nếu đoán theo trí nhớ). Đọc đủ ngữ cảnh trước khi sửa luôn rẻ hơn sửa lại từ đầu.

## Vòng lặp chuẩn

```
1. LOAD     Đọc AGENTS.md + .agents/rules/* + ROADMAP.md + MEMORY.md
2. ORIENT   Đọc phần liên quan trong PLAN / ARCHITECTURE / DESIGN + ADR liên quan
            Nếu dùng API thư viện ngoài: đọc .d.ts trong node_modules trước
3. BUILD    Test-first cho core/, làm đúng phạm vi milestone hiện tại
4. VERIFY   Chạy đủ cổng kiểm tra (.agents/rules/30-testing-and-gates.md)
5. RECORD   Cập nhật ROADMAP.md, MEMORY.md, agent-errors.md (nếu có lỗi/góp ý)
            Báo cáo trung thực kèm bằng chứng thực tế
```

## Tuyên bố trước khi sửa (Restate before build)

Trước khi sửa hoặc tạo file code đầu tiên trong phiên, nêu ngắn gọn:
1. Tác vụ cần làm thuộc milestone nào (M0–M6).
2. Danh sách file dự kiến chạm tới.
3. Hợp đồng/interface hoặc bất biến nào cần giữ.
4. Lệnh kiểm tra sẽ chạy để xác minh.

Nếu bất kỳ mục nào còn mơ hồ, dừng lại và hỏi người dùng (hoặc kiểm tra lại tài liệu) trước khi viết code.
