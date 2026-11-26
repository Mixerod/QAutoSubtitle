# 10 — Architecture & Code Conventions

## 1. Cấu trúc 5 tầng & Quy tắc import

```
app/       → Khởi tạo, nối module, bootstrap (được import tất cả)
ui/        → DOM, lắng nghe store (chỉ import state/ và core/; CẤM import services/)
state/     → Store, actions, reducer thuần, effects (import core/ và services/ qua interface)
services/  → ASR worker, audio decode, storage, video URL (chỉ import core/)
core/      → Thuần 100%: types, errors, time, cues, history, export, align, style
```

- Mỗi thư mục con trong `src/` phải có `index.ts` làm public API. Module khác chỉ import từ `index.ts`.
- Không vòng lặp import.
- `services/asr/worker.ts` chỉ import từ `core/` và `@huggingface/transformers`.

## 2. Thuần khiết ở `src/core/`

- Không import DOM, `window`, `document`, `Worker`, `localStorage`, `indexedDB`, `fetch`, `crypto` (nếu cần ID thì nhận từ tham số hoặc tạo ở `state/`).
- Không `Math.random()`, không `Date.now()` / `new Date()`.
- Dữ liệu bất biến: trả về bản sao mới, không mutate tham số đầu vào.
- Mảng `cues` luôn giữ thứ tự tăng dần theo `start`.

## 3. Xử lý lỗi có kiểu

- Mọi lỗi nghiệp vụ/service phải đi qua `AppError` với `ErrorCode` cố định (`subtitle-tool-ARCHITECTURE.md` §4.1).
- Không `catch {}` rỗng. Không nuốt lỗi thao tác chính.
- Lỗi ở UI hiển thị tiếng Việt có dấu qua bảng ánh xạ `ErrorCode → thông điệp` (`ui/errorMessages.ts`) kèm hành động gợi ý; không làm mất dữ liệu đang có.

## 4. Quy ước TypeScript & Code Style

- `tsconfig.json` bật: `strict: true`, `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes: true`.
- Cấm `any`. Dùng `unknown` và thu hẹp kiểu.
- Không thêm comment vào code (trừ chú thích giấy phép nếu có). Tên hàm, biến, kiểu phải tự giải thích.
- Tên biến/hàm/kiểu bằng tiếng Anh; chuỗi hiển thị cho người dùng bằng tiếng Việt có dấu.
- Một file một khái niệm chính; file vượt ~300 dòng cần xem xét tách.
- Không sửa code ngoài phạm vi milestone đang làm.
