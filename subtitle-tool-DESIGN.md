# THIẾT KẾ GIAO DIỆN & UX: Subtitle Tool

Tài liệu này là quy tắc bắt buộc cho giao diện. Agent không được tự chọn màu, font, hiệu ứng hay cách viết chữ ngoài những gì được ghi ở đây. Nếu cần thứ gì ngoài phạm vi, hỏi trước.

Mục tiêu: một công cụ làm việc chuyên nghiệp, trông như phần mềm sản xuất video hoặc soạn thảo, không giống landing page hay demo AI.

---

## 1. Nguyên tắc chung

1. **Công cụ, không phải trang quảng bá.** Không có hero, không có banner, không có lời chào, không có tính năng nổi bật bằng thẻ lớn.
2. **Nội dung là trung tâm.** Video và bảng transcript chiếm phần lớn màn hình. Khung giao diện nhỏ và im lặng.
3. **Ít chữ.** Nhãn ngắn, động từ hoặc danh từ. Không có đoạn giải thích dưới mỗi thành phần. Hướng dẫn chỉ xuất hiện khi người dùng cần và đúng lúc.
4. **Phản hồi rõ ràng.** Mọi thao tác có trạng thái: đang xử lý, xong, lỗi. Người dùng không bao giờ phải đoán.
5. **Không trang trí.** Mọi yếu tố thị giác phải có chức năng.

---

## 2. Danh sách cấm (anti-pattern)

Các thứ sau **không được xuất hiện** trong giao diện:

- Gradient ở nền, nút, chữ, hay viền. Kể cả gradient tím, xanh-hồng, hay bất kỳ gradient nào.
- Hiệu ứng phát sáng (glow), bóng đổ dày, glassmorphism (kính mờ), viền neon.
- Emoji dùng làm icon hoặc trang trí (✨, 🚀, 🎬, 💡, 🎉...). Icon phải là SVG.
- Icon kiểu "magic wand", "sparkles", "robot" để biểu thị AI. Dùng nhãn chữ thay thế, ví dụ "Nhận dạng".
- Chữ kiểu "Powered by AI", "Thông minh", "Siêu nhanh", "Chỉ với một cú click".
- Thẻ (card) lồng trong thẻ. Tối đa một cấp.
- Bo góc quá lớn (trên 8 px) cho khung chính. Bo tròn hoàn toàn chỉ dùng cho nút tròn nhỏ (icon button) và ô chọn màu.
- Hoạt ảnh bật lên, nhấp nháy, hoặc lặp lại liên tục. Ngoại trừ spinner khi đang xử lý.
- Banner thông báo "Mẹo:" hoặc "Bạn có biết?" trong giao diện.
- Đoạn văn mô tả dưới tiêu đề hoặc dưới nút. Mô tả dài đặt trong tooltip hoặc tài liệu, không đặt trên giao diện.
- Dấu chấm than, dấu chấm lửng nhiều lần, chữ in hoa toàn bộ trong thông báo.
- Font trang trí, font có chân không cần thiết, font Google Fonts ngoài danh sách.
- Hình minh họa, ảnh stock, avatar giả, số liệu giả.

---

## 3. Màu sắc

Bảng màu tối giản: trung tính và một màu nhấn duy nhất.

**Chế độ sáng:**

| Vai trò | Biến CSS | Giá trị |
|---|---|---|
| Nền ứng dụng | `--bg` | `#F5F5F4` |
| Nền bề mặt (panel) | `--surface` | `#FFFFFF` |
| Nền phụ (hover, ô input) | `--surface-2` | `#EEEEEC` |
| Viền | `--border` | `#D9D9D6` |
| Chữ chính | `--text` | `#1C1C1A` |
| Chữ phụ | `--text-2` | `#6B6B66` |
| Nhấn | `--accent` | `#2F5BEA` |
| Nhấn khi hover | `--accent-hover` | `#2449C4` |
| Chữ trên nhấn | `--on-accent` | `#FFFFFF` |
| Lỗi | `--danger` | `#C2372B` |
| Thành công | `--success` | `#2E7D4F` |
| Cảnh báo | `--warning` | `#9A6A00` |

Chỉ có giao diện sáng. Không có chế độ tối, không đọc `prefers-color-scheme`, không có nút chuyển giao diện.

Quy tắc:
- Màu nhấn chỉ dùng cho: nút chính, trạng thái chọn, cue đang phát, tiêu điểm bàn phím. Không dùng màu nhấn để trang trí.
- Không dùng màu cho nền lớn ngoài nền trung tính.
- Mọi cặp chữ/nền phải đạt tương phản WCAG AA (4.5:1 cho chữ thường).

---

## 4. Chữ (typography)

- Font giao diện: `Inter` không dùng. Dùng ngăn xếp hệ thống: `system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif`. Lý do: nhanh, không tải thêm, hiển thị tiếng Việt tốt trên mọi hệ điều hành.
- Font đóng gói sẵn chỉ cho phụ đề trên video (Noto Sans, subset Latin + Vietnamese).
- Cỡ chữ:

| Vai trò | Cỡ | Trọng số | Chiều cao dòng |
|---|---|---|---|
| Tiêu đề khu vực | 13 px | 600 | 18 px |
| Nhãn, nút | 13 px | 500 | 18 px |
| Nội dung bảng, ô nhập | 14 px | 400 | 20 px |
| Trạng thái, phụ | 12 px | 400 | 16 px |
| Đồng hồ thời gian | 13 px | 500, số cố định (`font-variant-numeric: tabular-nums`) | 18 px |

- Không có tiêu đề lớn trong ứng dụng. Ứng dụng không cần H1 hiển thị.
- Không viết hoa toàn bộ chữ, trừ nhãn viết tắt như SRT, VTT.
- Chữ thời gian dùng số cố định để các cột thẳng hàng.

---

## 5. Khoảng cách, lưới, bo góc, đổ bóng

- Lưới 4 px. Khoảng cách chỉ dùng: 4, 8, 12, 16, 24, 32 px.
- Bo góc: ô nhập và nút 6 px, panel 8 px, icon button 6 px. Không bo góc khác.
- Đổ bóng: chỉ dùng một mức cho dialog và menu: `0 4px 16px rgba(0,0,0,0.12)`. Không dùng bóng cho panel hoặc nút.
- Viền 1 px `--border` để phân vùng. Phân vùng bằng viền, không bằng nền khác màu.
- Chiều cao nút: 32 px (mặc định), 28 px (compact trong bảng), 40 px (nút chính trên điện thoại).

---

## 6. Icon

- Chỉ dùng icon SVG, nét 1.5 px, kích thước 16 px (trong nút chữ), 20 px (icon button).
- Bộ icon: Lucide (giấy phép ISC, cho phép dùng) hoặc bộ icon tự vẽ cùng phong cách. Chọn một bộ, dùng xuyên suốt. Không trộn nhiều bộ.
- Mọi icon-only button phải có `aria-label` và tooltip sau 500 ms.
- Không có icon trang trí cạnh tiêu đề.

---

## 7. Bố cục màn hình

Mặc định: máy tính, màn hình từ 1280 px. Đáp ứng xuống 960 px và điện thoại.

```
┌────────────────────────────────────────────────────────────────────┐
│ Subtitle Tool      [Mở video]  Mô hình [Small ▾]  Ngôn ngữ [Tiếng Việt ▾]  [Nhận dạng]  │ 48 px
├──────────────────────────────────────┬─────────────────────────────┤
│                                      │ [Transcript] [Kiểu chữ] [Căn script] [Xuất] │ 36 px
│                                      ├─────────────────────────────┤
│           Video                      │                             │
│        + phụ đề                      │   Nội dung tab              │
│                                      │   (bảng cue, form, ...)     │
│                                      │                             │
├──────────────────────────────────────┴─────────────────────────────┤
│ ▶  00:00:12.400 / 00:03:45.000        Sẵn sàng         Tự lưu 14:02 │ 40 px
└────────────────────────────────────────────────────────────────────┘
```

- Cột video: chiếm khoảng 60% chiều rộng. Cột bên phải: 40%, tối thiểu 360 px.
- Thanh công cụ trên cùng: chỉ có các điều khiển chính. Không có logo lớn.
- Thanh trạng thái dưới cùng: thời gian phát, trạng thái, thời điểm tự lưu.
- Không có sidebar điều hướng. Ứng dụng chỉ có một màn hình làm việc.

---

## 8. Thành phần cụ thể

### 8.1 Thanh công cụ
- Từ trái sang phải: tên ứng dụng (chữ, 13 px, không logo), nút "Mở video", chọn mô hình, chọn ngôn ngữ, nút "Nhận dạng".
- "Nhận dạng" là nút chính (nền `--accent`). Các nút khác là nút phụ (viền).
- Khi đang nhận dạng, "Nhận dạng" đổi thành "Hủy" và hiện thanh tiến trình mỏng ngay dưới thanh công cụ.
- Chọn mô hình hiển thị dung lượng cạnh tên, ví dụ "Small · 250 MB". Đây là thông tin cần thiết, không phải mô tả.

### 8.2 Khu vực video
- Dùng `<video controls>` gốc của trình duyệt. Không tự vẽ thanh điều khiển.
- Lớp phụ đề căn theo đáy video, cách đáy 5% chiều cao (mặc định, chỉnh được).
- Trước khi có video, hiển thị một vùng thả file với nhãn "Kéo video vào đây hoặc chọn tệp" và định dạng hỗ trợ. Không có hình minh họa.

### 8.3 Bảng transcript (tab "Transcript")
- Mỗi hàng: số thứ tự (mờ), thời gian bắt đầu, thời gian kết thúc, nội dung. Chiều cao hàng 32–40 px tùy nội dung.
- Thời gian hiển thị định dạng `00:00:12.400`. Sửa thời gian bằng ô nhập, Enter để lưu, Esc để hủy.
- Nội dung sửa trực tiếp. Không có nút "Sửa" riêng.
- Cue đang phát: nền `--accent` với độ mờ 10%, thanh trái rộng 2 px màu `--accent`.
- Hover hàng: nền `--surface-2`. Hàng được chọn: viền trái màu nhấn.
- Nút xóa và thêm cue hiện khi hover hoặc khi hàng có tiêu điểm bàn phím. Không hiện đồng thời trên mọi hàng.
- Thanh tìm kiếm trên đầu bảng, tìm trong nội dung, có nút xóa.

### 8.4 Tab "Kiểu chữ"
- Trên cùng: 4 preset dạng ô nhỏ có ảnh xem trước (chữ "Aa" trên nền). Không có mô tả dưới preset.
- Bên dưới: các điều khiển theo nhóm có tiêu đề ngắn: Chữ (font, cỡ, màu, đậm, nghiêng), Viền và nền, Vị trí.
- Cỡ chữ: slider kèm ô số. Màu: ô màu kèm mã hex.
- Có xem trước trên video ngay khi chỉnh. Không có khung xem trước riêng.
- Nếu tổ hợp màu không đạt tương phản, hiện một dòng cảnh báo ngắn màu `--warning`: "Độ tương phản thấp". Không giải thích thêm.
- Nút "Khôi phục mặc định" ở cuối tab.

### 8.5 Tab "Căn script"
- Ô văn bản lớn, placeholder: "Dán script, mỗi câu một dòng."
- Nút "Căn theo âm thanh". Khi đang chạy, hiện tiến trình.
- Kết quả: bảng gồm Câu, Bắt đầu, Kết thúc, Trạng thái. Trạng thái: "Khớp", "Một phần", "Không khớp" bằng chữ, kèm màu chữ (không kèm icon cảnh báo lớn).
- Hai nút dưới bảng: "Thay thế transcript" (nút chính), "Thêm vào transcript" (nút phụ).
- Không có đoạn giải thích thuật toán trên giao diện.

### 8.6 Tab "Xuất"
- Danh sách 4 định dạng dạng radio: TXT (chỉ chữ), TXT (có thời gian), SRT, VTT. Mỗi dòng: tên định dạng và đuôi file.
- Nút "Tải xuống" ở cuối. Vô hiệu hóa khi không có cue.
- Không có tùy chọn phức tạp ở v1.

### 8.7 Thanh trạng thái
- Bên trái: nút phát/dừng, thời gian hiện tại / tổng.
- Giữa: trạng thái hiện tại bằng chữ ngắn: "Sẵn sàng", "Đang tải mô hình 45%", "Đang nhận dạng 3/12", "Lỗi: ..." (lỗi có nút "Thử lại").
- Bên phải: "Đã lưu lúc 14:02" hoặc "Chưa lưu" (chỉ khi có thay đổi chưa lưu).
- Backend (WebGPU hoặc WASM) hiện trong tooltip của trạng thái, không hiện trên thanh.

### 8.8 Dialog
- Chỉ dùng cho: xác nhận hành động không hoàn tác (xóa toàn bộ transcript, thay thế transcript bằng kết quả căn), và thông báo lỗi nghiêm trọng.
- Tối đa hai nút: nút xác nhận (chữ mô tả hành động, ví dụ "Xóa transcript") và "Hủy".
- Không có biểu tượng cảnh báo lớn. Tiêu đề ngắn, một câu nội dung.
- Lỗi thông thường (không tải được model, file không đọc được) hiển thị trong thanh trạng thái hoặc dưới khu vực liên quan, không dùng dialog.

---

## 9. Trạng thái (state) bắt buộc cho mọi khu vực

| Khu vực | Trống | Đang xử lý | Lỗi | Thành công |
|---|---|---|---|---|
| Video | Vùng thả file | Đang đọc file | "Không mở được video này." + nút chọn file khác | Video hiện |
| Bảng transcript | "Chưa có transcript." + nút Nhận dạng (nếu có video) | Hàng đang điền dần khi có chunk | Thông báo trong thanh trạng thái | Bảng đầy đủ |
| Căn script | Ô trống | Thanh tiến trình | "Không có từ nào để căn. Nhận dạng trước." | Bảng kết quả |
| Xuất | Nút vô hiệu hóa, kèm lý do ngắn: "Chưa có nội dung." | — | — | Tải xuống bắt đầu |

- Không có màn hình "trang trống" trang trí. Trạng thái trống chỉ có một dòng chữ và một hành động.
- Spinner nhỏ 16 px, màu `--text-2`, chỉ dùng khi chờ dưới 10 giây. Lâu hơn thì dùng thanh tiến trình có phần trăm hoặc số đoạn.

---

## 10. Chuyển động

- Thời lượng: 120 ms cho hover và focus, 200 ms cho mở/đóng panel, không có chuyển động nào dài hơn 300 ms.
- Easing: `ease-out` cho xuất hiện, `ease-in` cho biến mất.
- Chỉ animate `opacity` và `transform`. Không animate `width`, `height`, `top`, `left`.
- Với `prefers-reduced-motion: reduce`, mọi chuyển động về 0 ms, trừ spinner.
- Không có hiệu ứng khi phụ đề xuất hiện trên bảng, không có hiệu ứng khi cue đổi.

---

## 11. Viết chữ cho giao diện (copy)

Quy tắc viết:
- Tiếng Việt có dấu, câu ngắn, không dài quá 8 từ cho nhãn và thông báo.
- Dùng động từ mệnh lệnh cho nút: "Mở video", "Nhận dạng", "Xuất", "Lưu", "Hủy", "Xóa".
- Thông báo lỗi: nói điều gì xảy ra, rồi nói việc người dùng có thể làm. Không xin lỗi, không dùng "Rất tiếc".
- Không dùng dấu chấm than.
- Không dùng từ "AI", "thông minh", "tự động hóa" trong giao diện. Dùng tên chức năng: "Nhận dạng giọng nói", "Căn theo âm thanh".
- Không có câu cảm ơn, câu chào, hay thông báo chúc mừng.

Bảng nhãn chuẩn (agent không được đặt nhãn khác nếu chưa có trong bảng):

| Ngữ cảnh | Nhãn |
|---|---|
| Nút mở video | Mở video |
| Nút nhận dạng | Nhận dạng |
| Đang nhận dạng | Hủy |
| Tab | Transcript · Kiểu chữ · Căn script · Xuất |
| Trạng thái sẵn sàng | Sẵn sàng |
| Tự lưu | Đã lưu lúc {HH:MM} |
| Chưa lưu | Chưa lưu |
| Xóa cue | Xóa |
| Thêm cue | Thêm dòng |
| Khôi phục style | Khôi phục mặc định |
| Xác nhận xóa transcript | Xóa transcript |

---

## 12. Truy cập và bàn phím

- Thứ tự tab đi theo thứ tự thị giác: thanh công cụ → video → tab → nội dung tab → thanh trạng thái.
- Tiêu điểm hiển thị: viền 2 px `--accent`, cách phần tử 2 px. Không xóa outline mặc định nếu không thay bằng thứ tốt hơn.
- Phím tắt: Space phát/dừng (khi tiêu điểm không ở ô nhập), ← → lùi/tới 5 giây, `[` `]` cue trước/sau, Ctrl+Z / Ctrl+Y hoàn tác, Ctrl+S xuất TXT có thời gian. Danh sách phím tắt xem bằng `?`, hiện trong một dialog nhỏ.
- Mọi thứ điều khiển được bằng bàn phím.

---

## 13. Đáp ứng (responsive)

- Từ 1280 px: bố cục như mục 7.
- 960–1279 px: cột phải thu lại còn 340 px.
- Dưới 960 px: một cột, video trên cùng, tab bên dưới. Nút trong thanh công cụ gom vào menu "..." nếu không đủ chỗ.
- Trên điện thoại: vùng chạm tối thiểu 40 px. Bảng transcript chuyển sang dạng danh sách một cột, thời gian hiển thị phía trên nội dung.

---

## 14. Kiểm tra giao diện trước khi báo cáo

Agent phải tự kiểm tra theo danh sách này, và ghi kết quả trong báo cáo:

- [ ] Không có gradient, bóng dày, glow, emoji, sparkles, robot.
- [ ] Không có đoạn mô tả nào dưới tiêu đề hoặc dưới nút ngoài danh sách cho phép (mục 8.8, 9).
- [ ] Mọi nhãn nằm trong bảng ở mục 11, hoặc đã được bổ sung và ghi trong báo cáo.
- [ ] Mọi trạng thái trong mục 9 đã được hiển thị và chụp màn hình.
- [ ] Tương phản WCAG AA cho tất cả cặp chữ/nền ở cả hai chế độ sáng và tối.
- [ ] Điều khiển được hết bằng bàn phím, tiêu điểm nhìn thấy được.
- [ ] Bố cục đúng ở 1280, 960, và 390 px.
- [ ] `prefers-reduced-motion` tắt được chuyển động.
- [ ] Chụp ảnh màn hình các trạng thái chính và đính kèm vào báo cáo để người giao việc duyệt.

---

## 15. Điểm mặc định đã chốt (có thể thay đổi)

- Người dùng chính: máy tính. Điện thoại là đáp ứng thứ cấp.
- Giao diện một ngôn ngữ: tiếng Việt.
- Giao diện sáng duy nhất.
- Không có màn hình chào, không có trang giới thiệu bên trong ứng dụng.
