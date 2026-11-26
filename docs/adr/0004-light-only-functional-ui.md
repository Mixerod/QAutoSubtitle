# ADR-0004: Light-Only Functional UI & Vietnamese Copy

- **Trạng thái:** Accepted
- **Nguồn:** `subtitle-tool-DESIGN.md` §1–§4, §11, §15

## Quyết định
- Giao diện công cụ chuyên nghiệp, tối giản, **chỉ có chế độ sáng** (light-only, không dark mode, không đọc `prefers-color-scheme`).
- Chỉ dùng CSS variables trong `theme.css`, system font stack cho UI, một bộ icon SVG duy nhất, và bảng nhãn tiếng Việt chuẩn tại `subtitle-tool-DESIGN.md` §11.
- Cấm gradient, glow, glassmorphism, emoji, icon sparkles/robot, và các từ tiếp thị ("AI", "Thông minh", "Powered by AI").

## Lý do
Giữ giao diện tập trung vào video và bảng transcript, tránh AI slop, đảm bảo tốc độ hiển thị và tính nhất quán trên mọi màn hình.
