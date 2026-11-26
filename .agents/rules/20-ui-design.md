# 20 — UI & Design Guardrails

Nguồn chi tiết: `subtitle-tool-DESIGN.md`. Agent không tự sáng tạo màu, font, hiệu ứng hay nhãn ngoài quy chuẩn.

## 1. Bắt buộc & Cấm (Anti-patterns)

- **Chỉ chế độ sáng (Light-only):** Không dark mode, không đọc `prefers-color-scheme`, không nút đổi theme. (Lưu ý: mục 14 dòng 268 trong `DESIGN.md` có ghi nhầm "hai chế độ sáng và tối" — bỏ qua phần tối, giữ light-only theo §3 và §15).
- **Cấm:** gradient, glow, bóng đổ dày, glassmorphism, viền neon, emoji làm icon, icon sparkles/magic wand/robot cho AI, từ "AI"/"Thông minh"/"Powered by AI", card lồng trong card (>1 cấp), bo góc >8 px cho khung chính, hoạt ảnh lặp (trừ spinner 16 px khi chờ <10s), câu giải thích dưới tiêu đề/nút, dấu chấm than (`!`).
- **Màu sắc:** Chỉ dùng CSS variables trong `theme.css` (`--bg`, `--surface`, `--surface-2`, `--border`, `--text`, `--text-2`, `--accent`, `--accent-hover`, `--on-accent`, `--danger`, `--success`, `--warning`). Không hardcode hex trong component (ngoại trừ giá trị mặc định trong `core/style/presets.ts`).
- **Font:** UI dùng system stack (`system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif`). Không dùng `Inter` hay Google Fonts. Chỉ đóng gói `Noto Sans` subset Latin + Vietnamese cho lớp phủ phụ đề trên video.
- **Icon:** Một bộ SVG duy nhất (Lucide hoặc tự vẽ nét 1.5 px), kích thước 16 px / 20 px. Mọi icon-only button phải có `aria-label` và tooltip.

## 2. Nhãn tiếng Việt & Trải nghiệm

- Dùng đúng bảng nhãn chuẩn trong `subtitle-tool-DESIGN.md` §11 (`Mở video`, `Nhận dạng`, `Hủy`, `Transcript · Kiểu chữ · Căn script · Xuất`, `Sẵn sàng`, `Đã lưu lúc {HH:MM}`, `Chưa lưu`, `Xóa`, `Thêm dòng`, `Khôi phục mặc định`, `Xóa transcript`).
- Câu ngắn ≤ 8 từ, động từ mệnh lệnh cho nút, không xin lỗi ("Rất tiếc...").
- Tương phản WCAG AA ≥ 4.5:1 cho tất cả cặp chữ/nền.
- `prefers-reduced-motion: reduce` tắt mọi chuyển động trừ spinner.
- Video dùng `<video controls>` gốc; overlay có `pointer-events: none`.
- Đáp ứng các mức: `1280px` (2 cột 60/40), `960px` (cột phải 340px), `390px` (1 cột, chạm ≥ 40px).
