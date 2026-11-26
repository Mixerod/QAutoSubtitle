# Audit hiệu năng M1–M5, 26/11/2026

## Đo trên Chromium headless, Windows

| File:Symbol | Độ phức tạp và trạng thái | Tác động RAM / CPU / latency | Tối ưu hoặc phần còn lại |
|---|---|---|---|
| core/align/normalize.ts:tokenizeText | Đạt, tuyến tính theo số ký tự | Suy luận từ code. Hai dạng token phục vụ khớp nguyên dấu và bỏ dấu | Giữ regex và chuẩn hóa hiện tại |
| core/align/needleman.ts:alignTokenSequences, wordAligner.ts:align | Đã sửa. Trước O(mn) thời gian và trace. Sau O(mn) thời gian xấu nhất, O(n) hàng DP cộng kết quả O(m), stack O(log m) | Trace trước ở 5.000 × 5.000 là 25.010.001 byte theo công thức. Đã đo ba lượt core với hai chuỗi giống nhau, 359,8–432,7 ms trước và 7,6–18,1 ms trên bản cuối | Bóc hậu tố khớp chính xác, tìm cột cắt bằng cách truyền đường traceback qua hàng giữa. Giữ thứ tự ưu tiên đường chéo, trên, trái. Ma trận nhỏ dùng TypedArray như cũ |
| state/store.ts:dispatch, services/align | Đã sửa. Clone đầu vào O(m+n) theo lượng dữ liệu | Đã đo 5.000 từ với một từ dư cuối script. Dispatch 2,2 ms, hoàn thành sau 556,9 ms kể cả worker | Dùng tích độ dài ký tự làm cận trên bảo thủ cho số ô. Hủy worker cũ khi thay đầu vào. Không cần ép anchor ở các cụm từ có thể làm đổi nghiệm |
| state/reducer.ts:asr/chunk, cues/model.ts:sortCues | Đã sửa. Chunk đúng thứ tự O(k) để kiểm tra, O(n+k) để ghép bất biến. Sai thứ tự vẫn sort O((n+k) log(n+k)) | Đã đo 30 vòng, mỗi vòng thêm 100 chunk × 50 cue theo thời gian. Đường ghép/sort cũ 146,8 ms, reducer mới 10,6 ms, không tính UI hay words | Một lần ghép cho luồng thông thường. Cả danh sách words vẫn cần sao chép tham chiếu mỗi chunk |
| core/cues/search.ts:findCueAt | Đã sửa. Playback O(log n), dựng chỉ mục O(n) khi đổi snapshot | Tái hiện cue [0,100) bị bỏ sót tại giây 10 khi có cue ngắn lồng bên trong. Mỗi chỉ mục Float64 dùng 8 byte/cue | Tra thêm thời điểm kết thúc lớn nhất của từng tiền tố. Caller không cung cấp index có fallback O(n) khi binary search trượt |
| core/cues/history.ts:pushHistory | Đạt theo code. O(h), h ≤ 50 mặc định | Dùng chung đối tượng cue. Mỗi phiên bản danh sách còn giữ O(n) tham chiếu | Giữ structural sharing |
| services/asr/worker.ts:handleTranscribe | Đạt về chia đoạn. Tối đa 60 s mỗi lần gọi pipeline. PCM gốc O(thời lượng) | subarray là view, toàn bộ backing buffer còn sống đến cuối phiên. Spike M0 đo WASM q8 tiny mất 39,359 s cho clip 60 s | Giữ Transferable và segment. Chưa đo lại inference thật trên GPU desktop. Fallback bắt lỗi load chưa xử lý được GPU treo không reject |
| state/effects.ts:createEffects, services/asr/workerClient.ts:cancel | Đã sửa, một job chạy và một yêu cầu mới nhất chờ | Unit test kiểm đếm ba lần start qua hủy thành hai lần decode và một lần load. Test riêng kiểm terminate worker đang load | Hủy cả load và transcribe. Decode đang chạy được chờ đến khi kết thúc, giúp tránh hai buffer lớn cùng tồn tại |
| services/audio/decode.ts:decodeAudioTo16kMono | Đã sửa. O(số mẫu) | Đã đo file WAV PCM16 mono 8 kHz tổng hợp, 10 phút 1.218 → 273 ms, peak working set renderer 328 → 187 MiB. 30 phút 2.634 → 804 ms, 791 → 351 MiB | Decode thẳng ở 16 kHz, chỉ render để downmix nếu đa kênh. Transfer xác nhận buffer bị detach. Test stereo kiểm mức mẫu sau downmix |
| services/storage/autosave.ts:createAutosave | Đã sửa. Debounce 500 ms, snapshot mới nhất, ghi tuần tự O(kích thước snapshot) | Trước sửa, ép idle chạy sau clear làm 5.000 cue xuất hiện lại. Unit test sau sửa đếm 0 lần ghi cũ. Có test ghi lỗi rồi ghi lại | Dùng số phiên để vô hiệu tác vụ cũ. Idle có timeout. Một khóa latest và TTL 7 ngày khi load. Dọn mục hết hạn chạy trong luồng load bất đồng bộ |
| services/storage/indexedDbKv.ts:transact | Đã sửa vòng đời kết nối và lỗi | Theo code, trước đây lỗi put có thể trả thành công, không đóng DB rõ ràng. E2E đã kiểm restore đúng dữ liệu | Chờ commit, xử lý abort, đóng DB trong finally |
| ui/components/CueTable.ts:renderWindow, ui/styles/base.css | Đã sửa. DOM O(số hàng trong viewport + overscan). Tìm kiếm O(tổng ký tự) khi đổi query/dữ liệu | Đã tái hiện scrollTop 56.000 → 0 trước sửa. Sau sửa, E2E 5.000 cue tới được hàng cuối ở chín viewport, dưới 40 hàng DOM | Giữ spacer và hàng chung giữa hai cửa sổ, gom scroll vào RAF. Chiều cao hàng ảo cố định theo breakpoint, textarea cuộn nội bộ khi dài |
| ui/components/AlignPanel.ts:renderResults | Đã sửa. O(số dòng) tổng cộng, tối đa 64 dòng tạo mỗi lượt | Theo code, trước đây tạo toàn bộ bảng trong một lượt. DOM cuối vẫn tuyến tính | Chia lô dựng kết quả, hủy lượt đang chờ khi kết quả thay đổi |
| ui/components/SubtitleOverlay.ts:tick | Đạt theo code. O(log n) mỗi frame với chỉ mục | Play bật RAF, pause/ended hủy. DOM chỉ ghi khi text đổi. Chưa profile ngân sách 1 ms trên GPU desktop | Giữ dirty-check theo text để cập nhật cả khi sửa cùng ID |
| core/export/*:format, ui/components/ExportPanel.ts:downloadExport | Tuyến tính theo kích thước văn bản xuất | Suy luận. Chuỗi trung gian và Blob có thể cùng tồn tại. Chưa đo long task lúc xuất transcript lớn | Đo với file dài nếu xuất trở thành đường chậm |
| app/main.ts:onSelectFile | Cần theo dõi khi chọn file liên tiếp | Suy luận. Các probe metadata có thể hoàn thành khác thứ tự lựa chọn | Đề xuất áp dụng số phiên cho probe khi xử lý riêng luồng chọn file |

## Điều kiện đo và giới hạn

Mỗi phép đo audio dùng một renderer mới. PeakWorkingSet64 do Windows cung cấp bao gồm cả renderer, dữ liệu tạo fixture và bộ nhớ ngoài JS heap. Mỗi thời lượng có một lượt trước và sau. Đã kiểm kích thước PCM tương ứng 38.400.000 và 115.200.000 byte. Một giờ PCM mono 16 kHz cần 230.400.000 byte theo công thức. Chưa đo clip video 60 phút hay Safari và Firefox. Giữ kiến trúc nguyên file khiến container video lớn vẫn cần đọc toàn bộ qua file.arrayBuffer().

Test Playwright cuộn và sửa hàng cuối với chuỗi dài ở 960×600, 1024×768, 1280×720, 1366×768, 1440×900, 1536×864, 1920×1080, 2560×1440 và 390×844. Kiểm tra chiều rộng nội dung của chính vùng cuộn. Kết quả 120/120 so khớp với implementation trước trong spike, cộng Vitest dùng ma trận tham chiếu độc lập trên bản cuối. Các kết quả này bao phủ fixture đã chạy.

## File thay đổi trong đợt audit

- src/app/main.ts
- src/core/align/align.test.ts
- src/core/align/needleman.ts
- src/core/cues/search.test.ts
- src/core/cues/search.ts
- src/core/index.ts
- src/services/asr/workerClient.ts
- src/services/audio/decode.ts
- src/services/storage/autosave.test.ts
- src/services/storage/autosave.ts
- src/services/storage/indexedDbKv.ts
- src/state/effects.ts
- src/state/reducer.test.ts
- src/state/reducer.ts
- src/state/store.ts
- src/ui/components/AlignPanel.ts
- src/ui/components/CueTable.ts
- src/ui/components/SubtitleOverlay.ts
- src/ui/styles/base.css
- src/services/align/index.ts
- src/services/align/worker.ts
- src/services/asr/workerClient.test.ts
- src/state/effects.test.ts
- tests/e2e/performance.spec.ts
