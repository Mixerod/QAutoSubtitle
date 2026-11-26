# Nhật ký lỗi Agent & Cách làm hiệu quả — QAutoSubtitle

Mỗi khi agent mắc lỗi khi code/build/test, hoặc nhận góp ý sửa sai từ người dùng, ghi vào đây.
- Lỗi gặp từ **2 lần** trở lên → nâng cấp thành rule trong `.agents/rules/` (hoặc lint/test check nếu máy kiểm được).
- Lỗi nghiêm trọng (mất dữ liệu, vi phạm bản quyền AGPL, đoán API sai gây làm lại từ đầu) → thành rule ngay lần đầu.

## Danh sách lỗi

### ERR-001: GitHub Actions Linux lỗi `npm ci` do `onnxruntime-node` tải CUDA binary (404)
- **Ngày:** 2026-11-26
- **Milestone:** M4 (Deploy GitHub Pages)
- **Loại:** thiếu kiểm chứng CI sau push
- **Chi phí làm lại:** sửa vài dòng
- **Lần gặp:** 1
- **Nguyên nhân:** Trên runner `ubuntu-latest` (Linux x64), postinstall của `onnxruntime-node` (kéo theo `@huggingface/transformers`) tự tải `onnxruntime-linux-x64-gpu-1.21.0.tgz` và bị 404. Ngoài ra agent báo link GitHub Pages trước khi chờ workflow chạy xong.
- **Cách phòng tránh / Máy kiểm:** Đặt `ONNXRUNTIME_NODE_INSTALL_CUDA: skip` trong `.github/workflows/deploy.yml` và luôn kiểm tra `gh run watch` + HTTP 200 trên URL thật trước khi báo deploy xong.
- **Trạng thái:** Đang theo dõi

### Mẫu ghi lỗi
```markdown
### ERR-001: <Tên lỗi ngắn>
- **Ngày:** YYYY-MM-DD
- **Milestone:** M?
- **Loại:** đoán API / vi phạm tầng / thiếu test / sai UI rule / hiểu sai yêu cầu
- **Chi phí làm lại:** sửa vài dòng / viết lại một phần / làm lại từ đầu
- **Lần gặp:** 1
- **Nguyên nhân:** ...
- **Cách phòng tránh / Máy kiểm:** ...
- **Trạng thái:** Đang theo dõi | Đã thành rule
```

## Cách làm hiệu quả (để lặp lại có chủ đích)

- Đọc `.d.ts` trong `node_modules` trước khi viết code tích hợp `@huggingface/transformers` và `vite-plugin-singlefile`.
- Chạy `tsc --noEmit` + Vitest ngay sau mỗi thay đổi ở `core/` trước khi nối lên `state/` và `ui/`.
- 2026-11-26, M5. Khi đổi DP sang chỉ số đoạn, biến điểm bên trái trùng tên offset cột. TypeScript phát hiện trước khi bàn giao. Đã đổi tên và so traceback với ma trận tham chiếu.
