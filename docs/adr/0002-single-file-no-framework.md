# ADR-0002: Single-File HTML Build Without UI Framework

- **Trạng thái:** Accepted
- **Nguồn:** `subtitle-tool-PLAN.md` §1, §4; `subtitle-tool-ARCHITECTURE.md` §3, §9.6

## Quyết định
- Không dùng React/Vue/Svelte; viết UI bằng HTML + CSS + TypeScript thuần (`src/ui/dom.ts`).
- Dùng Vite + `vite-plugin-singlefile` để đóng gói toàn bộ thành một file `dist/index.html` duy nhất (mục tiêu < 2 MB chưa tính model), đóng gói kèm subset font `Noto Sans` (Latin + Vietnamese).

## Lý do
Người dùng cuối chỉ cần mở một file `dist/index.html` trên trình duyệt (hoặc tải từ GitHub Pages) mà không cần backend hay cài đặt. Không dùng framework giúp giảm kích thước bundle và độ phức tạp cho một màn hình làm việc duy nhất.
