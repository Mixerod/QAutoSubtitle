# KIẾN TRÚC: Subtitle Tool

Tài liệu này bổ sung cho `subtitle-tool-PLAN.md`. Khi hai tài liệu mâu thuẫn, tài liệu này được ưu tiên về cấu trúc code, còn file kế hoạch được ưu tiên về tính năng.

Nguyên tắc: **source code có kiến trúc nhiều module, build cuối cùng gộp thành một file `dist/index.html`.** Người dùng cuối chỉ thấy một file. Agent và người bảo trì làm việc với các module.

---

## 1. Nguyên tắc thiết kế

1. **Tách lõi thuần khỏi DOM và worker.** Logic xử lý thời gian, phụ đề, xuất file, căn chuỗi không được import DOM, `window`, `Worker`, hay `localStorage`. Nhờ vậy test được bằng Vitest trên Node, không cần trình duyệt.
2. **Mọi giao tiếp giữa các tầng đi qua interface được định nghĩa rõ.** Không module nào gọi trực tiếp implementation của module khác ngoài API công khai (`index.ts` của module đó).
3. **Phụ thuộc chỉ đi một chiều.** Không có vòng lặp import.
4. **Dữ liệu bất biến ở tầng lõi.** Hàm lõi nhận dữ liệu và trả về dữ liệu mới, không sửa tại chỗ.
5. **Lỗi có kiểu, không nuốt lỗi.** Mọi lỗi đi qua `AppError` với mã lỗi cố định. Không có `catch {}` rỗng.
6. **Thay thế được implementation.** Bộ nhận dạng, bộ căn chỉnh, bộ xuất file đều là interface. Thêm forced alignment sau này chỉ là thêm một implementation mới.

---

## 2. Các tầng (layers) và quy tắc phụ thuộc

```
┌──────────────────────────────────────────────┐
│ app/      Khởi tạo, nối các module, bootstrap │
├──────────────────────────────────────────────┤
│ ui/       Thành phần DOM, lắng nghe store     │
├──────────────────────────────────────────────┤
│ state/    Store trung tâm, action, selector   │
├──────────────────────────────────────────────┤
│ services/ asr (worker), decode, storage       │
├──────────────────────────────────────────────┤
│ core/     Thuần: cue, thời gian, export, align│
└──────────────────────────────────────────────┘
```

Quy tắc phụ thuộc (phải được kiểm tra tự động, xem mục 9):
- `core/` không import gì từ các tầng khác, và không import DOM API hay Web API.
- `services/` chỉ import từ `core/`.
- `state/` import từ `core/` và `services/` (qua interface).
- `ui/` import từ `state/` và `core/`. **Không** import từ `services/` trực tiếp. Mọi thao tác có tác dụng phụ đi qua action của `state/`.
- `app/` là nơi duy nhất được import tất cả.
- `services/asr/worker.ts` là entry point của Web Worker, chỉ import từ `core/` và thư viện Transformers.js.

---

## 3. Cấu trúc thư mục (phiên bản chi tiết)

```
subtitle-tool/
├── package.json
├── tsconfig.json                 # strict: true, noUncheckedIndexedAccess: true
├── vite.config.ts                # build singlefile, worker format: 'es'
├── eslint.config.js              # kiểm tra quy tắc phụ thuộc
├── .dependency-cruiser.cjs       # (tùy chọn) kiểm tra vòng lặp import
├── index.html
├── public/
│   └── fonts/
│       └── NotoSans-subset.woff2 # Latin + Vietnamese
├── src/
│   ├── app/
│   │   ├── main.ts               # bootstrap: tạo store, services, mount UI
│   │   └── config.ts             # hằng số: model mặc định, giới hạn, khóa localStorage
│   │
│   ├── core/                     # THUẦN, không DOM, không worker
│   │   ├── index.ts              # API công khai của core
│   │   ├── types.ts              # Cue, Word, Segment, StyleConfig, AppError (type-only)
│   │   ├── errors.ts             # AppError, ErrorCode (enum chuỗi), helper tạo lỗi
│   │   ├── time/
│   │   │   ├── format.ts         # formatTime(seconds, 'srt'|'vtt'|'human'), parseTime
│   │   │   └── format.test.ts
│   │   ├── cues/
│   │   │   ├── model.ts          # validateCue, sortCues, insertCue, removeCue, updateCue
│   │   │   ├── search.ts         # findCueAt(cues, t) — binary search, O(log n)
│   │   │   ├── history.ts        # undo/redo stack (immutable snapshots, giới hạn 50)
│   │   │   └── *.test.ts
│   │   ├── export/
│   │   │   ├── exporter.ts       # interface Exporter + registry
│   │   │   ├── srt.ts
│   │   │   ├── vtt.ts
│   │   │   ├── txt.ts            # plain, timed
│   │   │   ├── golden/           # file mẫu chuẩn để so sánh
│   │   │   └── *.test.ts
│   │   ├── align/
│   │   │   ├── aligner.ts        # interface Aligner
│   │   │   ├── normalize.ts      # NFC, bỏ dấu câu, bản có/không dấu
│   │   │   ├── needleman.ts      # căn chuỗi toàn cục, thuần
│   │   │   ├── wordAligner.ts    # implementation v1 của Aligner
│   │   │   └── *.test.ts
│   │   └── style/
│   │       ├── presets.ts        # 4 preset: classic, box, yellow, minimal
│   │       ├── toCss.ts          # StyleConfig → CSSProperties (thuần, không DOM)
│   │       ├── contrast.ts       # tính tỷ lệ tương phản WCAG
│   │       └── *.test.ts
│   │
│   ├── services/
│   │   ├── asr/
│   │   │   ├── transcriber.ts    # interface Transcriber (contract)
│   │   │   ├── protocol.ts       # kiểu message worker ↔ main (discriminated union)
│   │   │   ├── worker.ts         # Web Worker entry: nhận message, chạy pipeline
│   │   │   ├── whisperTransformers.ts  # implementation Transcriber dùng Transformers.js
│   │   │   ├── workerClient.ts   # implement Transcriber phía main, bọc Worker
│   │   │   ├── fakeTranscriber.ts# dùng cho test, trả kết quả cố định
│   │   │   └── *.test.ts         # contract test: cùng bộ test chạy trên fake và thật
│   │   ├── audio/
│   │   │   ├── decode.ts         # File → AudioBuffer → Float32Array 16 kHz mono
│   │   │   └── decode.test.ts    # (chạy Playwright, không Vitest thuần)
│   │   ├── storage/
│   │   │   ├── kv.ts             # interface KeyValueStore
│   │   │   ├── localStorageKv.ts # implement, bọc try/catch
│   │   │   ├── memoryKv.ts       # dùng cho test
│   │   │   └── autosave.ts       # lưu cues + style, khôi phục khi tải lại
│   │   └── video/
│   │       └── objectUrl.ts      # tạo và revoke object URL an toàn
│   │
│   ├── state/
│   │   ├── store.ts              # store đơn giản: getState, dispatch, subscribe(selector)
│   │   ├── state.ts              # kiểu AppState và giá trị khởi tạo
│   │   ├── actions.ts            # định nghĩa action (discriminated union)
│   │   ├── reducer.ts            # reducer thuần: (state, action) → state mới
│   │   ├── effects.ts            # xử lý tác dụng phụ: gọi transcriber, decode, autosave
│   │   └── reducer.test.ts
│   │
│   └── ui/
│       ├── components/
│       │   ├── Toolbar.ts
│       │   ├── VideoPanel.ts     # <video> + lớp phủ
│       │   ├── SubtitleOverlay.ts
│       │   ├── CueTable.ts       # bảng transcript, sửa text/thời gian
│       │   ├── StylePanel.ts
│       │   ├── AlignPanel.ts     # dán script, xem kết quả căn
│       │   ├── ExportPanel.ts
│       │   ├── StatusBar.ts
│       │   └── Dialog.ts         # thông báo lỗi, xác nhận
│       ├── dom.ts                # helper tạo element, không framework
│       ├── keyboard.ts           # phím tắt: space, ←/→, Ctrl+Z/Ctrl+Y
│       ├── a11y.ts               # aria-live, focus trap cho Dialog
│       └── styles/
│           ├── base.css
│           └── theme.css         # biến CSS, hỗ trợ dark/light, prefers-reduced-motion
│
└── tests/
    ├── e2e/
    │   ├── transcribe.spec.ts
    │   ├── style.spec.ts
    │   ├── export.spec.ts
    │   └── align.spec.ts
    └── fixtures/
        ├── clip-vi-30s.mp4
        ├── clip-vi-30s.ref.txt   # transcript tham chiếu thủ công
        └── script-vi-30s.txt
```

Ghi chú:
- Mỗi thư mục con có `index.ts` làm API công khai. Module bên ngoài chỉ import từ `index.ts`, không import file nội bộ.
- Tên file test nằm cạnh file được test (`*.test.ts`).

---

## 4. Các interface (hợp đồng giữa các module)

Agent phải định nghĩa đúng các interface này trước khi viết implementation. Đây là hợp đồng, không được thay đổi nếu chưa được phê duyệt.

### 4.1 Lỗi (core/errors.ts)
```ts
export type ErrorCode =
  | 'VIDEO_UNREADABLE' | 'AUDIO_DECODE_FAILED' | 'MODEL_LOAD_FAILED'
  | 'MODEL_NETWORK_FAILED' | 'WEBGPU_UNAVAILABLE' | 'OUT_OF_MEMORY'
  | 'TRANSCRIBE_FAILED' | 'TRANSCRIBE_CANCELLED'
  | 'CUE_INVALID' | 'ALIGN_NO_WORDS' | 'STORAGE_UNAVAILABLE';

export class AppError extends Error {
  constructor(readonly code: ErrorCode, message: string, readonly cause?: unknown) {
    super(message);
  }
}
```

### 4.2 Cue và thời gian (core/types.ts)
```ts
export interface Cue {
  readonly id: string;
  readonly start: number;   // giây, >= 0
  readonly end: number;     // giây, > start
  readonly text: string;    // không rỗng khi xuất
  readonly unmatched?: boolean;
}
export interface Word { readonly text: string; readonly start: number; readonly end: number; }
```

### 4.3 Exporter (core/export/exporter.ts)
```ts
export interface ExportMeta { readonly title: string; readonly language: string; }
export interface Exporter {
  readonly id: 'srt' | 'vtt' | 'txt-plain' | 'txt-timed';
  readonly extension: string;
  readonly mime: string;
  format(cues: readonly Cue[], meta: ExportMeta): string;  // thuần
}
```
- Mọi exporter trả về chuỗi đã có BOM khi cần. Việc tạo Blob và tải file nằm ở `ui/`, không ở `core/`.

### 4.4 Aligner (core/align/aligner.ts)
```ts
export interface AlignInput { readonly script: string; readonly words: readonly Word[]; }
export interface AlignResult {
  readonly cues: readonly Cue[];          // mỗi câu của script một cue
  readonly matchStatus: readonly ('full' | 'partial' | 'none')[];
}
export interface Aligner {
  readonly id: string;
  align(input: AlignInput): AlignResult;  // thuần
}
```
- `wordAligner` là implementation v1. Forced alignment âm thanh về sau cũng implement `Aligner`, và tầng trên không cần sửa.

### 4.5 Transcriber (services/asr/transcriber.ts)
```ts
export interface TranscribeOptions {
  readonly language: string;      // mã Whisper, ví dụ 'vietnamese'
  readonly wantWords: boolean;
}
export type TranscribeEvent =
  | { readonly type: 'progress'; readonly processedSec: number; readonly totalSec: number }
  | { readonly type: 'chunk'; readonly cues: readonly Cue[]; readonly words?: readonly Word[] }
  | { readonly type: 'done' }
  | { readonly type: 'error'; readonly error: AppError };

export interface Transcriber {
  readonly backend: 'webgpu' | 'wasm' | 'unknown';
  load(modelId: ModelId, onProgress: (pct: number) => void): Promise<void>;
  transcribe(audio: Float32Array, opts: TranscribeOptions, onEvent: (e: TranscribeEvent) => void): Promise<void>;
  cancel(): void;
}
export type ModelId = 'whisper-tiny' | 'whisper-base' | 'whisper-small';
```
- `workerClient.ts` và `fakeTranscriber.ts` đều implement interface này. Cùng một bộ contract test chạy trên cả hai.

### 4.6 Protocol worker (services/asr/protocol.ts)
```ts
export const PROTOCOL_VERSION = 1;
export type WorkerRequest =
  | { v: 1; id: number; type: 'load'; modelId: ModelId }
  | { v: 1; id: number; type: 'transcribe'; audio: Float32Array; language: string; wantWords: boolean }
  | { v: 1; id: number; type: 'cancel' };
export type WorkerResponse =
  | { v: 1; id: number; type: 'loadProgress'; pct: number }
  | { v: 1; id: number; type: 'loaded'; backend: 'webgpu' | 'wasm' }
  | { v: 1; id: number; type: 'chunk'; cues: Cue[]; words?: Word[] }
  | { v: 1; id: number; type: 'progress'; processedSec: number; totalSec: number }
  | { v: 1; id: number; type: 'done' }
  | { v: 1; id: number; type: 'error'; code: ErrorCode; message: string };
```
- `audio` được truyền bằng transferable (`postMessage(msg, [audio.buffer])`) để không sao chép.
- Mọi message có `id` để ghép request và response. Không dùng `id` trùng.
- Worker kiểm tra `v === PROTOCOL_VERSION`, nếu không khớp thì trả lỗi.

### 4.7 Store và action (state/)
```ts
export type Action =
  | { type: 'video/loaded'; file: File; url: string; duration: number }
  | { type: 'model/select'; modelId: ModelId }
  | { type: 'asr/start' } | { type: 'asr/progress'; pct: number }
  | { type: 'asr/chunk'; cues: Cue[]; words?: Word[] } | { type: 'asr/done' }
  | { type: 'asr/cancel' } | { type: 'asr/failed'; error: AppError }
  | { type: 'cue/update'; id: string; patch: Partial<Pick<Cue, 'text' | 'start' | 'end'>> }
  | { type: 'cue/insertAfter'; id: string } | { type: 'cue/remove'; id: string }
  | { type: 'history/undo' } | { type: 'history/redo' }
  | { type: 'style/patch'; patch: Partial<StyleConfig> } | { type: 'style/preset'; preset: StylePreset }
  | { type: 'align/run'; script: string } | { type: 'align/apply'; mode: 'replace' | 'add' }
  | { type: 'ui/seek'; time: number } | { type: 'ui/subtitlesVisible'; visible: boolean };
```
- `reducer` là hàm thuần. Mọi thay đổi cue đi qua reducer và được ghi vào lịch sử undo.
- `effects.ts` lắng nghe action `asr/start`, `video/loaded`, `align/run` rồi gọi service. Kết quả quay lại store bằng action.

---

## 5. Luồng dữ liệu

```
UI event ──► dispatch(action) ──► reducer (thuần) ──► state mới
                  │                                      │
                  └──► effects ──► services ──► action ──┘
                                                         │
                                      subscribe(selector) ◄┘──► UI cập nhật
```

- UI không bao giờ sửa state trực tiếp.
- UI chỉ đọc state qua `subscribe(selector)`. Selector trả về giá trị nhỏ nhất cần thiết, để tránh render lại thừa.
- Vòng lặp overlay không đi qua store mỗi frame. Nó đọc `video.currentTime` và gọi `findCueAt` trực tiếp, chỉ dispatch khi cue thay đổi.

---

## 6. Chất lượng và hiệu năng (để tool "xịn")

**Ngân sách hiệu năng:**
- Luồng UI không bị chặn quá 50 ms bởi bất kỳ tác vụ nào. Nhận dạng, decode, căn chuỗi lớn đều chạy trong worker hoặc chia nhỏ.
- Cập nhật overlay mỗi frame dưới 1 ms (chỉ là tìm cue và gán `textContent` khi thay đổi).
- Bảng transcript 2000 cue vẫn cuộn mượt. Dùng danh sách ảo (virtual list) nếu vượt 300 cue. Đây là ngưỡng để agent đo, không phải để đoán.

**Trải nghiệm:**
- Undo/redo cho mọi thao tác sửa cue, tối thiểu 50 bước (phím tắt Ctrl+Z / Ctrl+Y, hoặc Cmd trên macOS).
- Phím tắt: Space phát/dừng, ←/→ lùi/tới 5 giây, `[` và `]` chuyển đến cue trước/sau.
- Tự động lưu cue và style vào IndexedDB (qua `services/storage`), khôi phục khi tải lại trang. Hiển thị rõ "Đã lưu lúc HH:MM".
- Cảnh báo trước khi đóng tab khi có thay đổi chưa xuất.

**Truy cập (accessibility):**
- Mọi nút có nhãn văn bản hoặc `aria-label`. Điều hướng được bằng bàn phím.
- Thông báo trạng thái (đang nhận dạng, đã xong, lỗi) đi qua vùng `aria-live`.
- Dialog có focus trap và đóng bằng Esc.
- Các preset style phải đạt tỷ lệ tương phản WCAG AA tối thiểu 4.5:1 giữa chữ và nền. Module `core/style/contrast.ts` kiểm tra và UI cảnh báo nếu người dùng chọn tổ hợp kém.
- Tôn trọng `prefers-reduced-motion`: không dùng hoạt ảnh trượt cho bảng transcript.
- Giao diện chỉ có chế độ sáng (xem `subtitle-tool-DESIGN.md`).

**Thiết kế:**
- Biến CSS cho màu, khoảng cách, cỡ chữ (`theme.css`). Không có màu cứng rải rác trong component.
- Bố cục đáp ứng: hai cột trên màn hình từ 960 px, một cột dưới đó.

---

## 7. Xử lý lỗi (end-to-end)

- Mọi lỗi từ service được bọc thành `AppError` với `code`.
- `effects.ts` bắt lỗi, dispatch `asr/failed` hoặc tương đương. Không để lỗi nổi lên console và biến mất.
- `ui/Dialog` hiển thị thông báo bằng tiếng Việt, theo bảng ánh xạ `ErrorCode → thông điệp`. Bảng ánh xạ nằm ở `ui/errorMessages.ts`.
- Mỗi thông báo lỗi có một hành động gợi ý (thử lại, đổi model, đổi file).
- Lỗi không làm mất dữ liệu đã có. Ví dụ: nhận dạng thất bại thì cue cũ vẫn còn.

---

## 8. Quy ước code

- TypeScript `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`.
- Không dùng `any`. Nếu bắt buộc, dùng `unknown` và thu hẹp kiểu. Lint sẽ báo lỗi khi có `any`.
- Hàm lõi trong `core/` là thuần: không đọc thời gian hiện tại, không ngẫu nhiên, không I/O. Nếu cần UUID, nhận từ bên ngoài hoặc dùng `crypto.randomUUID` ở `state/`.
- Một file chỉ export một khái niệm chính. File vượt 300 dòng cần được xem lại.
- Không comment trong code, trừ chú thích giấy phép. Tên hàm và biến phải tự giải thích.
- Tên biến, hàm, kiểu viết bằng tiếng Anh. Chuỗi hiển thị cho người dùng viết tiếng Việt có dấu.
- Không import chéo tầng (xem mục 2). Lint sẽ chặn.

---

## 9. Kiểm tra tự động cho kiến trúc

Các kiểm tra này chạy trong CI hoặc trước khi báo cáo hoàn thành:

1. `tsc --noEmit` không lỗi.
2. ESLint với `eslint-plugin-boundaries` (hoặc tương đương): cấm import vi phạm quy tắc phụ thuộc ở mục 2, cấm `any`.
3. Vitest: toàn bộ unit test của `core/` và `state/` pass. Contract test của `Transcriber` chạy trên `fakeTranscriber` và `whisperTransformers` cùng lúc.
4. Không có vòng lặp import (dependency-cruiser hoặc `madge --circular`).
5. Playwright: các luồng e2e trong `tests/e2e/` pass.
6. `npm run build` tạo `dist/index.html` duy nhất, không có request ra ngoài ngoài model Hugging Face và font đã đóng gói.

---

## 10. Quy trình làm việc của agent

Để giảm bịa đặt (hallucination), agent phải làm theo thứ tự sau:

1. **Đọc trước, viết sau.** Với mỗi API của thư viện bên ngoài (Transformers.js, ffmpeg.wasm, Playwright), đọc file kiểu (`.d.ts`) và README của phiên bản đã cài trong `node_modules`. Không dùng API chỉ dựa trên trí nhớ. Nếu không tìm thấy trong tài liệu đã cài, viết một spike test nhỏ để xác minh trước khi dùng.
2. **Chốt interface trước.** Tạo tất cả file `types.ts`, `transcriber.ts`, `protocol.ts`, `exporter.ts`, `aligner.ts`, `actions.ts` với đúng nội dung ở mục 4, kèm `tsc` pass. Chưa viết implementation.
3. **Viết test trước cho tầng lõi.** Test cho `core/` viết trước, implementation sau.
4. **Implementation theo milestone.** Mỗi milestone chỉ đụng đến module liên quan. Không sửa module không thuộc milestone đó trừ khi có lý do ghi rõ trong báo cáo.
5. **Kiểm tra trước khi báo cáo.** Chạy đủ mục 9 trước khi nói một milestone xong.
6. **Ghi nhận giả định.** Mọi chỗ không chắc (ví dụ tham số Whisper, hành vi trình duyệt cụ thể) phải được ghi trong báo cáo như một mục "chưa xác minh", kèm cách xác minh. Không được ẩn điều không chắc chắn.
7. **Không thêm dependency ngoài danh sách** mà chưa hỏi. Danh sách được chốt trong `subtitle-tool-PLAN.md` mục 4, cộng với các dev dependency sau: `vitest`, `@playwright/test`, `eslint`, `eslint-plugin-boundaries`, `typescript`, `vite`, `vite-plugin-singlefile`.

---

## 10b. Cache và sử dụng bộ nhớ

**Model (lớn nhất, quan trọng nhất):**
- Lưu file model đã tải vào Cache Storage (hoặc IndexedDB nếu thư viện dùng cách đó). Lần sau không tải lại từ mạng.
- Khóa cache gồm tên model và phiên bản, để đổi phiên bản thì tải mới.
- Kiểm tra cache trước khi tải. Hiển thị "Đã tải sẵn" thay vì tiến trình khi có cache.
- Nút "Xóa model đã tải" trong phần cài đặt, để người dùng lấy lại dung lượng.
- Worker giữ model trong bộ nhớ sau lần nạp đầu. Chỉ giải phóng khi người dùng đổi model hoặc đóng tab.

**Audio và video:**
- Âm thanh đã decode và resample (Float32Array 16 kHz) chỉ giữ trong lúc nhận dạng. Xong thì bỏ tham chiếu để trình duyệt thu hồi bộ nhớ.
- Truyền Float32Array sang worker bằng transferable, không sao chép, để tránh gấp đôi bộ nhớ.
- Video không được đọc hết vào bộ nhớ. Dùng `File` và object URL, để trình duyệt tự stream.
- Revoke object URL khi đổi video hoặc đóng.
- Clip dài (trên 30 phút): decode và nhận dạng theo đoạn, không giữ toàn bộ buffer nếu có thể. Agent đo mức bộ nhớ đỉnh và ghi vào báo cáo.

**Kết quả và trạng thái:**
- Cue và style lưu trong bộ nhớ, tự lưu IndexedDB có debounce 500 ms, không ghi mỗi lần gõ phím.
- Lịch sử undo giữ tối đa 50 snapshot, snapshot dùng chung cấu trúc bất biến để không nhân đôi dữ liệu.
- Không giữ kết quả nhận dạng thô (chunk gốc) sau khi đã chuyển thành cue, trừ mảng `words` cần cho căn script.

**Kiểm tra:** agent đo bộ nhớ đỉnh trong Chrome DevTools khi nhận dạng clip 10 phút và 30 phút, ghi số liệu vào báo cáo.

---

## 11. Thứ tự triển khai theo module

Bổ sung cho các milestone trong file kế hoạch:

- **M0 (spike):** `services/asr/whisperTransformers.ts` và `worker.ts` tối thiểu, để kiểm tra API. Kết quả spike ghi vào báo cáo, không giữ code spike trong nhánh chính.
- **M1:** `core/types`, `core/errors`, `core/time`, `core/cues`, `core/history`, `state/*`, `services/asr/*`, `services/audio/decode`, `ui/components/{Toolbar,VideoPanel,CueTable,StatusBar,Dialog}`.
- **M2:** `core/style/*`, `ui/components/{SubtitleOverlay,StylePanel}`, `services/storage/*` (autosave).
- **M3:** `core/export/*`, `ui/components/ExportPanel`.
- **M4:** `vite.config.ts` singlefile, kiểm tra mục 9.6.
- **M5:** `core/align/*`, `ui/components/AlignPanel`, `state` action `align/*`.
- **M6 (tùy chọn):** `services/ffmpeg` và đốt phụ đề.

Mỗi milestone kết thúc với bộ kiểm tra của mục 9 pass.
