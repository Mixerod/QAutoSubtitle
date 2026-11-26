# KẾ HOẠCH: Subtitle Tool chạy trên trình duyệt (single HTML)

Tài liệu này là đặc tả để giao cho agent thực hiện. Mọi quyết định đã được chốt ở đây. Nếu gặp điểm chưa rõ, agent phải hỏi lại, không tự quyết.

---

## 1. Mục tiêu

Xây một công cụ web tĩnh, đóng gói thành **một file HTML duy nhất**, để gửi cho người khác dùng. Người dùng:

1. Mở file HTML trên trình duyệt.
2. Chọn video (mp4, hoặc định dạng trình duyệt đọc được) từ máy.
3. Công cụ nhận dạng giọng nói tiếng Việt (hoặc ngôn ngữ chọn) **ngay trên máy người dùng** bằng Whisper.
4. Người dùng xem video có phụ đề chạy theo đúng thời điểm âm thanh.
5. Người dùng tùy chỉnh phụ đề (cỡ chữ, font, màu, style, vị trí).
6. Người dùng xuất transcript: chỉ chữ (TXT), có thời gian (TXT có timestamp), SRT, VTT.
7. (Tính năng bổ sung) Người dùng dán script có sẵn, công cụ căn script đó theo thời gian của âm thanh.

Ràng buộc cứng:
- Video **không bao giờ** được upload lên server. Không có backend.
- Chất lượng video gốc **không đổi**: phụ đề hiển thị bằng lớp phủ DOM, không mã hóa lại video ở v1.
- Chấp nhận cần internet để tải thư viện và model (lần đầu, sau đó cache).
- Không thu thập analytics, không gọi API bên thứ ba có khóa (API key).

Không phải mục tiêu (v1):
- Nhận dạng trực tiếp (live) từ micro hoặc tab.
- Dịch thuật.
- Tài khoản người dùng, lưu cloud.
- Xuất video đã đốt phụ đề vào file mp4 (để sang Phase 4).
- Căn chỉnh forced alignment bằng mô hình âm thanh (để sang Phase 5, xem mục 9).

---

## 2. Bối cảnh đã kiểm tra (tham khảo, không copy code)

Đã tìm trên GitHub và web, có các dự án gần giống:

| Dự án | Đặc điểm | Ghi chú |
|---|---|---|
| open-subs/opensubs (AGPL-3.0) | Chạy Whisper trong trình duyệt bằng transformers.js, WebGPU với WASM dự phòng, 12 kiểu style, highlight từng từ, xuất SRT/VTT/ASS, đốt phụ đề vào MP4 bằng libass WASM + WebCodecs | Gần nhất với mục tiêu. **Giấy phép AGPL-3.0: chỉ học ý tưởng, không copy code vào dự án này trừ khi chấp nhận AGPL.** |
| alansods/subtitle-generator | Không backend. Whisper-small với WebGPU, fallback whisper-base WASM. Xem và duyệt phụ đề trong lúc xem video. Dùng ffmpeg.wasm để đốt phụ đề | Tham khảo luồng review và đốt phụ đề |
| deifos/basedsubtitles | Whisper.js (WebGPU/WASM), xuất MP4 có phụ đề bằng Mediabunny, cache model | Tham khảo cách cache model |
| x007xyz/flycut-caption | Component React, chỉnh sửa phụ đề trực quan, xuất SRT/JSON/đốt video | Tham khảo UI chỉnh sửa |
| xenova/whisper-web | Ứng dụng mẫu chính thức của Transformers.js | Tham khảo cách dùng worker |
| AIex7/Local-Whisper-Captions (Chrome extension) | Phụ đề overlay trực tiếp từ audio tab | Khác mục tiêu (live) |
| hclivess/whisperer, absadiki/subsai, LRSnowX/whisperjav | Công cụ desktop/Python, xuất SRT | Không phải single HTML |

**Khoảng trống chưa có dự án nào làm đủ:** tính năng "dán script có sẵn, tự căn theo audio, trên trình duyệt, không backend". Đây là điểm khác biệt chính của dự án này. Các công cụ căn script đã biết đều là Python (easyaligner) hoặc dùng API trả phí (ElevenLabs, không hỗ trợ tiếng Việt).

---

## 3. Chức năng chi tiết

### F1. Nạp video
- Input: `<input type="file" accept="video/*,audio/*">` và kéo-thả vào vùng drop.
- Hiển thị tên file, dung lượng, thời lượng (đọc từ `<video>.duration` sau khi `loadedmetadata`).
- Cảnh báo nếu thời lượng > 60 phút: "Clip dài, quá trình có thể mất lâu và tốn bộ nhớ".
- Từ chối file không đọc được, báo lỗi rõ: "Trình duyệt không đọc được audio của file này. Thử file mp4 (H.264 + AAC)".
- Phát video bằng `<video controls>` (không tắt controls mặc định).

### F2. Chọn model và ngôn ngữ
- Dropdown model: `whisper-small` (mặc định khi có WebGPU), `whisper-base` (mặc định khi không có WebGPU), `whisper-tiny` (tùy chọn, nhanh nhất, kém chính xác).
- Dropdown ngôn ngữ: Tiếng Việt (mặc định), Tự nhận diện, Tiếng Anh, và danh sách ngôn ngữ phổ biến khác.
- Khi ngôn ngữ là Tiếng Việt, luôn truyền ngôn ngữ cố định, không để tự nhận diện.
- Hiển thị dung lượng model (ước lượng: tiny ~40MB, base ~75MB, small ~250MB; **agent phải kiểm tra kích thước thật từ Hugging Face trước khi ghi con số này vào UI**).
- Hiển thị tiến trình tải model (%) và cho biết đang chạy WebGPU hay WASM.

### F3. Nhận dạng (transcribe)
- Chạy trong **Web Worker**, không chạy trên luồng UI.
- Quy trình:
  1. Decode audio từ file bằng `AudioContext.decodeAudioData` (đọc ArrayBuffer của file).
  2. Resample về **16 kHz, mono, Float32Array** bằng `OfflineAudioContext` (Whisper trong Transformers.js yêu cầu định dạng này).
  3. Gửi Float32Array cho worker chạy pipeline `automatic-speech-recognition` của Transformers.js.
  4. Bật `return_timestamps` (chunk-level, hoặc word-level nếu phiên bản hỗ trợ), `chunk_length_s: 30`, `stride_length_s: 5`.
- Hiển thị tiến trình: "Đang nhận dạng đoạn X / Y" (tính theo thời lượng đã xử lý trên tổng thời lượng).
- Có nút **Hủy**: terminate worker, giữ lại kết quả đã có.
- Kết quả là mảng `Cue { id, start: number, end: number, text: string }` lưu trong bộ nhớ.
- **Agent phải xác minh** tên tham số ngôn ngữ và timestamp trong đúng phiên bản `@huggingface/transformers` đang dùng. Không dựa vào trí nhớ.

### F4. Bảng transcript (trình chỉnh sửa)
- Danh sách cue: cột thời gian (`00:00:01.200 → 00:00:04.800`) và cột text.
- Click một cue thì video nhảy đến `start` của cue đó.
- Khi video phát, cue đang hiển thị được tô sáng và tự cuộn vào giữa.
- Sửa text trực tiếp (contenteditable hoặc textarea) và lưu vào bộ nhớ.
- Sửa thời gian: v1 cho phép sửa `start` và `end` bằng input số (giây, 3 chữ số thập phân). Kiểm tra `start < end` và không chồng lấn với cue trước.
- Nút xóa cue, nút thêm cue trống sau cue hiện tại.

### F5. Phụ đề trên video (overlay)
- Lớp phủ là một `<div>` tuyệt đối, đặt đè lên `<video>` trong cùng một container có `position: relative`.
- Cập nhật nội dung bằng `requestAnimationFrame` khi video đang phát, hoặc sự kiện `timeupdate` nếu không đủ mượt.
- Tìm cue đang hiện bằng tìm kiếm nhị phân trên mảng cue đã sắp xếp theo `start` (không duyệt tuyến tính).
- Khi video đang ở khoảng không có cue, lớp phủ rỗng.
- Lớp phủ không được chặn click vào controls của video (`pointer-events: none`).
- Tuỳ chọn bật/tắt phụ đề.

### F6. Tùy chỉnh style phụ đề
Mỗi tùy chọn cập nhật ngay lập tức trên lớp phủ, không cần nhận dạng lại.

| Thuộc tính | Lựa chọn | Mặc định |
|---|---|---|
| Cỡ chữ | Slider 12–72 px, hoặc preset S/M/L/XL (theo % chiều cao video) | M |
| Font | Noto Sans (đóng gói sẵn), Arial, Times New Roman, Verdana, Georgia, Tahoma | Noto Sans |
| Màu chữ | Color picker | #FFFFFF |
| Viền chữ (outline) | Bật/tắt, màu, độ dày 0–4 px | Bật, #000000, 2 px |
| Nền hộp | Bật/tắt, màu, độ mờ 0–100% | Tắt |
| Đổ bóng | Bật/tắt | Tắt |
| Đậm / nghiêng | Checkbox | Tắt |
| Vị trí | Dưới / Trên, và khoảng cách lề (%) | Dưới, 5% |
| Căn lề | Trái / Giữa / Phải | Giữa |
| Preset style | Classic (trắng viền đen), Box (nền đen 70%), Vàng (chữ vàng viền đen), Tối giản (không viền, đổ bóng) | Classic |

- Preset chỉ là tập giá trị có sẵn, người dùng vẫn chỉnh tiếp được.
- Lưu cài đặt style vào `localStorage` (khóa `subtool.style.v1`). Nếu `localStorage` lỗi, bỏ qua, không làm hỏng ứng dụng.
- Font tiếng Việt: **agent phải kiểm tra font đóng gói có đủ ký tự có dấu tiếng Việt** (ă â đ ê ô ơ ư và tổ hợp dấu thanh) bằng cách render thử. Font hệ thống (Arial, Times New Roman...) đã đủ ký tự tiếng Việt trên Windows, macOS.
- Lưu ý kích thước: Noto Sans đóng gói phải dùng subset tiếng Latin + tiếng Việt để giữ file HTML nhỏ. Mục tiêu: file HTML chính (không tính model) dưới 2 MB.

### F7. Xuất file
| Định dạng | Nội dung | Tên file |
|---|---|---|
| TXT (chỉ chữ) | Các cue nối lại, mỗi cue một dòng, không có thời gian | `{tên-video}.txt` |
| TXT (có thời gian) | `[HH:MM:SS.mmm → HH:MM:SS.mmm] text`, mỗi cue một dòng | `{tên-video}-timed.txt` |
| SRT | Chuẩn SubRip, số thứ tự, `HH:MM:SS,mmm --> HH:MM:SS,mmm` | `{tên-video}.srt` |
| VTT | WebVTT, header `WEBVTT`, `HH:MM:SS.mmm --> HH:MM:SS.mmm` | `{tên-video}.vtt` |

- Xuất bằng `Blob` + `URL.createObjectURL` + thẻ `<a download>`.
- Mã hóa UTF-8, **có BOM** với TXT và SRT để Windows Notepad hiển thị đúng tiếng Việt.
- Xuất SRT/VTT dùng đúng style thời gian (dấu phẩy với SRT, dấu chấm với VTT).
- Nếu chưa có cue nào, nút xuất bị vô hiệu hóa.

### F8. Căn script có sẵn (tính năng khác biệt)
Đây là tính năng mới, không có trong các dự án đã tìm. Thiết kế v1 như sau.

**Đầu vào:** người dùng dán script (văn bản thuần, nhiều đoạn). Mỗi dòng không trống là một câu cần căn.

**Thuật toán v1 (không cần mô hình thêm, chạy hoàn toàn trên JS):**
1. Chạy nhận dạng (F3) để có transcript có thời gian ở mức từ (word-level). Bắt buộc phải có word-level timestamp. Nếu phiên bản Transformers.js không trả về word-level, agent phải báo lại và dừng, không tự chuyển sang thuật toán khác.
2. Chuẩn hóa cả script và transcript:
   - Chuyển về chữ thường, Unicode NFC.
   - Bỏ dấu câu.
   - Tách thành token theo khoảng trắng.
   - Tạo hai phiên bản token: giữ dấu tiếng Việt, và bỏ dấu (diacritic-stripped) bằng `normalize('NFD')` rồi xóa ký tự combining.
3. Căn chuỗi token script với chuỗi token transcript bằng **Needleman-Wunsch** (căn chỉnh chuỗi toàn cục). Điểm: khớp đầy đủ = +2 (so sánh bản có dấu), khớp khi bỏ dấu = +1, không khớp = -1, khoảng trống = -1. Các giá trị này là điểm khởi đầu, agent phải thử và ghi kết quả.
4. Mỗi câu của script nhận `start` = thời gian bắt đầu của token khớp đầu tiên, `end` = thời gian kết thúc của token khớp cuối cùng. Nếu câu không có token khớp nào, đánh dấu cờ `unmatched` và cho người dùng nhập tay.
5. Tạo cue mới từ kết quả căn, thay thế hoặc giữ song song với transcript (người dùng chọn).
6. Hiển thị bảng kết quả: câu, thời gian, trạng thái (khớp đầy đủ / khớp một phần / không khớp). Câu không khớp được tô màu cảnh báo.

**Giới hạn đã biết (phải nói rõ với người dùng trong UI):**
- Độ chính xác phụ thuộc vào chất lượng nhận dạng. Nếu Whisper nghe sai nhiều, căn sẽ lệch.
- Thuật toán này căn theo **từ**, không phải theo âm vị, nên không chính xác bằng forced alignment thật.

**Tiêu chí chấp nhận F8:** với một clip tiếng Việt 5 phút có script đúng 100%, ít nhất 90% câu được căn trong vòng ±0.5 giây so với thời điểm thật (agent phải tự đo bằng cách nghe và ghi thời điểm mẫu cho 20 câu).

### F9. Đốt phụ đề vào video (Phase 4, không làm ở v1)
- Dùng ffmpeg.wasm. Có thể cần bản build có libass để filter `subtitles` hoạt động.
- Chỉ làm sau khi agent đã chứng minh được một bản spike chạy trên Chrome desktop với clip 1 phút.
- Đây là bước duy nhất làm video bị mã hóa lại. Phải có cảnh báo: "Video sẽ được mã hóa lại, chất lượng có thể thay đổi".

---

## 4. Tech stack

| Hạng mục | Chọn | Lý do |
|---|---|---|
| Ngôn ngữ | TypeScript (strict) | Dễ kiểm tra kiểu cho cấu trúc cue và worker |
| Build | Vite | Chuẩn, hỗ trợ worker |
| Đóng gói single file | vite-plugin-singlefile | Ra một file `index.html` duy nhất |
| UI | HTML + CSS + TypeScript thuần, **không** framework | Giảm kích thước và độ phức tạp. Đủ cho một trang |
| Nhận dạng | `@huggingface/transformers` (Transformers.js, bản 3.x trở lên; agent ghi rõ phiên bản đã cài) | Chạy Whisper trên WebGPU/WASM |
| Model | `Xenova/whisper-small`, `Xenova/whisper-base`, `Xenova/whisper-tiny` (ONNX, từ Hugging Face Hub) | Đã được chuyển sang ONNX cho Transformers.js |
| Worker | Web Worker riêng cho nhận dạng | Không chặn UI |
| Đốt phụ đề (Phase 4) | ffmpeg.wasm | Chạy trên trình duyệt |
| Kiểm thử | Vitest cho logic thuần (xuất SRT/VTT, căn chuỗi, tìm cue nhị phân); Playwright cho luồng end-to-end | Tách được logic khỏi trình duyệt |
| Quản lý gói | npm | Mặc định |
| Hosting | GitHub Pages hoặc gửi trực tiếp file `index.html` | Không cần backend |

**Không dùng:** backend, cơ sở dữ liệu, đăng nhập, API key, CDN tự chọn (ngoại trừ CDN của Hugging Face cho model).

**Ghi chú về Transformers.js:** tải model và thư viện từ Hugging Face Hub, cần internet lần đầu. Cache do trình duyệt quản lý (IndexedDB/Cache Storage). Agent phải xác minh cơ chế cache của phiên bản đang dùng.

---

## 5. Cấu trúc thư mục

```
subtitle-tool/
├── package.json
├── tsconfig.json
├── vite.config.ts          # cấu hình singlefile
├── index.html              # khung giao diện
├── src/
│   ├── main.ts             # khởi tạo, nối các module
│   ├── state.ts            # trạng thái: cues, style, model, video
│   ├── video/
│   │   ├── loader.ts       # F1: nạp file, đọc metadata
│   │   └── overlay.ts      # F5: lớp phủ phụ đề, tìm cue nhị phân
│   ├── asr/
│   │   ├── worker.ts       # Web Worker, chạy Transformers.js
│   │   ├── client.ts       # giao tiếp với worker, tiến trình, hủy
│   │   └── decode.ts       # decodeAudioData + resample 16 kHz mono
│   ├── editor/
│   │   └── cueTable.ts     # F4: bảng transcript
│   ├── style/
│   │   ├── presets.ts      # các preset style
│   │   └── panel.ts        # F6: bảng tùy chỉnh
│   ├── export/
│   │   ├── srt.ts          # F7
│   │   ├── vtt.ts
│   │   ├── txt.ts
│   │   └── download.ts     # Blob + thẻ a
│   ├── align/
│   │   ├── normalize.ts    # F8: chuẩn hóa, bỏ dấu
│   │   ├── needleman.ts    # F8: căn chuỗi
│   │   └── scriptAlign.ts  # F8: nối script với transcript
│   └── time/
│       └── format.ts       # định dạng HH:MM:SS.mmm, parse
├── assets/fonts/           # Noto Sans subset (Latin + Vietnamese)
└── tests/
    ├── export.test.ts
    ├── format.test.ts
    ├── needleman.test.ts
    ├── cueSearch.test.ts
    └── e2e.spec.ts
```

---

## 6. Mô hình dữ liệu

```ts
type Cue = {
  id: string;          // crypto.randomUUID()
  start: number;       // giây, số thực
  end: number;         // giây, số thực, > start
  text: string;        // không được rỗng khi xuất
  unmatched?: boolean; // dùng cho F8
};

type Word = { text: string; start: number; end: number };

type StyleConfig = {
  preset: 'classic' | 'box' | 'yellow' | 'minimal' | 'custom';
  fontFamily: string;
  fontSizeMode: 'px' | 'percent';
  fontSizeValue: number;
  color: string;           // #RRGGBB
  bold: boolean;
  italic: boolean;
  outlineEnabled: boolean;
  outlineColor: string;
  outlineWidth: number;    // 0–4
  bgEnabled: boolean;
  bgColor: string;
  bgOpacity: number;       // 0–1
  shadow: boolean;
  position: 'bottom' | 'top';
  marginPercent: number;
  align: 'left' | 'center' | 'right';
};

type AppState = {
  videoFile: File | null;
  videoUrl: string | null;     // URL.createObjectURL, phải revoke khi đổi file
  duration: number;
  modelId: 'whisper-tiny' | 'whisper-base' | 'whisper-small';
  language: string;            // mã Whisper, ví dụ 'vietnamese'
  cues: Cue[];
  words: Word[] | null;        // có sau khi nhận dạng, dùng cho F8
  style: StyleConfig;
  subtitlesVisible: boolean;
};
```

**Quy tắc:**
- `cues` luôn được sắp xếp theo `start` tăng dần. Sau mỗi thao tác sửa, sắp xếp lại.
- Không cho phép `end <= start`.
- Khi đổi file video, revoke `videoUrl` cũ.

---

## 7. Giao diện (bố cục)

Bố cục hai cột trên màn hình rộng, một cột trên điện thoại:

```
┌──────────────────────────────────────────────────────────────┐
│ [Tải video]  Model: [small ▼]  Ngôn ngữ: [Tiếng Việt ▼]  [Nhận dạng] [Hủy] │
├───────────────────────────────────┬──────────────────────────┤
│                                   │ Tab: [Transcript] [Style] [Căn script] [Xuất] │
│   <video controls>                ├──────────────────────────┤
│     + lớp phủ phụ đề              │  (nội dung tab)          │
│                                   │                          │
├───────────────────────────────────┴──────────────────────────┤
│ Trạng thái: đang tải model 45% · WebGPU · đã xử lý 3/12 đoạn │
└──────────────────────────────────────────────────────────────┘
```

- Nút "Nhận dạng" bị vô hiệu hóa khi chưa có video.
- Nút "Xuất" bị vô hiệu hóa khi chưa có cue.
- Thanh trạng thái luôn hiển thị: trạng thái model, backend (WebGPU/WASM), tiến trình, lỗi.
- Có nút bật/tắt phụ đề trên video.
- Giao diện tiếng Việt là mặc định. Không cần đa ngôn ngữ ở v1.

---

## 8. Xử lý lỗi và giới hạn

| Tình huống | Hành vi |
|---|---|
| Trình duyệt không có WebGPU | Tự động chuyển sang WASM. Hiển thị "Đang chạy WASM, sẽ chậm hơn" |
| Không tải được model (mất mạng) | Thông báo lỗi, nút thử lại, không làm mất video đang mở |
| `decodeAudioData` lỗi | Báo: "Không đọc được audio của file này. Thử file mp4 H.264 + AAC" |
| Bộ nhớ không đủ | Bắt lỗi, báo "Clip quá dài với máy này. Thử model nhỏ hơn hoặc cắt clip" |
| Người dùng đóng tab khi đang nhận dạng | Worker bị hủy tự nhiên, không cần xử lý thêm |
| Cue có `end <= start` | Không lưu, hiển thị lỗi ở ô đó |
| Xuất khi cue rỗng | Nút bị vô hiệu hóa |
| localStorage bị chặn | Bỏ qua, dùng style mặc định |

Giới hạn v1:
- Khuyến nghị thời lượng dưới 60 phút. Trên 60 phút vẫn cho chạy nhưng hiện cảnh báo.
- Không lưu project. Đóng tab là mất transcript (có thể xuất trước khi đóng). Ghi rõ trên giao diện.

---

## 9. Lộ trình (milestone), mỗi bước có tiêu chí kiểm tra

**M0. Spike kỹ thuật (làm trước, bắt buộc)**
- Cài Transformers.js, chạy Whisper-tiny trên một clip tiếng Việt 1 phút trong Web Worker.
- Xác minh: tham số ngôn ngữ, timestamp chunk, word-level timestamp (có/không), cơ chế cache.
- Đo thời gian xử lý trên máy thật.
- **Kiểm tra:** ghi lại bảng kết quả (phiên bản, backend, thời gian, có word-level hay không). Nếu không có word-level, báo lại cho người giao việc trước khi làm F8.

**M1. Nạp video + nhận dạng + bảng transcript**
- F1, F2 (model tiny/base/small), F3, F4 (sửa text, sửa thời gian, click để nhảy).
- **Kiểm tra:** clip 1 phút và 10 phút nhận dạng xong, không treo UI, hủy hoạt động.

**M2. Overlay phụ đề và style**
- F5, F6 đầy đủ, preset, lưu localStorage.
- **Kiểm tra:** video phát, phụ đề đổi đúng thời điểm (sai lệch dưới 0.2 giây khi kiểm tra bằng mắt ở 5 cue mẫu), style đổi tức thì.

**M3. Xuất file**
- F7 đầy đủ, có BOM, đúng định dạng SRT/VTT.
- **Kiểm tra:** Vitest cho srt.ts và vtt.ts, mở file SRT bằng VLC và Notepad, tiếng Việt hiển thị đúng.

**M4. Đóng gói single file và thử gửi người khác**
- `npm run build` ra `dist/index.html` duy nhất.
- **Kiểm tra:** mở file bằng cách double-click trên Chrome, Edge, Firefox, Safari (desktop). Trên Android Chrome, ghi rõ kết quả (chạy được hoặc không, và vì sao).

**M5. Căn script (F8)**
- Làm sau khi M1–M4 ổn định.
- **Kiểm tra:** tiêu chí chấp nhận ở mục F8.

**M6 (tùy chọn, Phase 4). Đốt phụ đề vào video (F9)**
- Chỉ làm sau khi spike ffmpeg.wasm thành công.

Quy trình giao việc: agent làm lần lượt M0 → M5. Sau mỗi milestone, báo kết quả kiểm tra (đạt/không đạt, số liệu cụ thể). Không chuyển sang milestone sau nếu milestone trước chưa đạt.

---

## 10. Kiểm thử

**Unit (Vitest):**
- `format.ts`: `formatSrt(0)` = `00:00:00,000`; `formatVtt(3661.5)` = `01:01:01.500`; parse ngược lại khớp.
- `srt.ts`: số thứ tự liên tục, dấu phẩy, không có cue rỗng, có BOM.
- `vtt.ts`: có header `WEBVTT`, dấu chấm.
- `txt.ts`: bản chỉ chữ không có timestamp, bản có timestamp đúng định dạng.
- `cueSearch`: tìm đúng cue ở đầu, giữa, cuối, và khoảng trống giữa hai cue trả về null.
- `needleman.ts`: khớp hoàn toàn, khớp một phần, script dài hơn transcript, transcript dài hơn script.
- `normalize.ts`: "Xin chào" và "xin chao" cho cùng kết quả khi bỏ dấu.

**End-to-end (Playwright):**
1. Mở trang, tải một clip mẫu 30 giây.
2. Nhận dạng xong, có ít nhất một cue.
3. Đổi cỡ chữ, kiểm tra lớp phủ có style mới.
4. Xuất SRT, kiểm tra file tải về có nội dung.
5. Nhập script, căn, kiểm tra bảng kết quả.

**Bộ dữ liệu kiểm thử (agent phải chuẩn bị hoặc hỏi người giao việc):**
- 3 clip tiếng Việt: 1 phút, 10 phút, 30 phút. Ghi rõ nguồn và quyền sử dụng.
- Một bản transcript tham chiếu thủ công cho clip 1 phút, để tính WER (tỷ lệ lỗi từ). Ghi kết quả với từng model.

---

## 11. Quy ước code (bắt buộc)

- Không thêm comment vào code (trừ comment chú thích giấy phép, nếu có).
- Thay đổi chính xác, chỉ chạm những gì cần thiết cho chức năng đang làm. Không refactor code không liên quan.
- Không thêm dependency ngoài danh sách ở mục 4 nếu chưa hỏi.
- Mọi chuỗi hiển thị cho người dùng viết tiếng Việt có dấu.
- Đặt tên biến và hàm bằng tiếng Anh.
- Không commit lên git trừ khi được yêu cầu. Không đẩy lên remote.
- Không copy code từ OpenSubs (AGPL-3.0). Chỉ học ý tưởng, viết lại từ đầu.

---

## 12. Bàn giao

Khi xong, agent phải báo cáo:
1. Phiên bản Transformers.js, model, backend đã chạy được trên máy kiểm thử.
2. Bảng kết quả M0–M5: đạt/không đạt, số liệu thời gian xử lý, WER (nếu đo).
3. Đường dẫn file `dist/index.html` và kích thước file.
4. Danh sách trình duyệt đã thử và kết quả từng cái.
5. Các điểm chưa làm được hoặc chưa xác minh, nói rõ lý do.

---

## 13. Những điểm agent phải xác minh (không được tự đoán)

- Tên tham số ngôn ngữ và timestamp trong phiên bản Transformers.js đang dùng.
- Model `Xenova/whisper-*` có word-level timestamp không.
- Dung lượng thật của từng model.
- Font đóng gói có đủ dấu tiếng Việt.
- Hành vi `decodeAudioData` với mp4 trên từng trình duyệt.
- Cơ chế cache model và giới hạn bộ nhớ trên Safari và Firefox.

---

## 14. Câu hỏi còn mở (cần người giao việc trả lời trước khi làm F8)

1. Có chấp nhận căn script theo thuật toán căn từ (mục F8) làm bản đầu không, hay cần forced alignment âm thanh ngay từ đầu? (Forced alignment thật cần thêm mô hình và công sức lớn hơn.)
2. Người dùng chủ yếu dùng máy tính hay điện thoại?
3. Có cần đa ngôn ngữ giao diện không, hay chỉ tiếng Việt?
