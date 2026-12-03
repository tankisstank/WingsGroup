# Tài liệu E11 — Zalo Mini App

- `analysis.md`: phân tích báo cáo, đối chiếu repo và phạm vi sản phẩm.
- `codex-consultation.md`: phản biện kiến trúc độc lập.
- `audit-disposition.md`: đưa finding thành AC/gate bắt buộc.
- `codex-backlog-validation.md`: xác nhận độc lập PASS ở mức backlog, không phải implementation/release.
- `tracking-report.md`: kết quả Harness, lệnh sync và readback Plane.
- `plane-e11.mjs`: bổ sung metadata/chi tiết AC và kiểm tra đúng 71 item của riêng E11.

Epic/story packet: `docs/stories/epics/E11-zalo-mini-app/`.

## Giới hạn nền tảng

API type Epic và API native Epic hiện trả `402 Payment required`. Không thay đổi gói. Dùng work item cha **E11 (Epic logic)**, US con và AC cháu. Không nhận là Epic native. Script chỉ dọn Module E11 do import lần này tạo, có external source/id và thời điểm phù hợp; không xóa Module/issue cũ khác.

## Kiểm tra / đồng bộ lại

Từ repo root:

```powershell
node source/strategy/zalo-mini-app-2026-11-14/plane-e11.mjs --local-test
```

Từ `app/`, luôn giới hạn 10 mã mới khi đồng bộ:

```powershell
$env:PLANE_STORY_IDS = 'US-097,US-098,US-099,US-100,US-101,US-102,US-103,US-104,US-105,US-106'
pnpm run plane:preview
# Chỉ khi đổi cấu trúc:
pnpm run plane:import:structure
# Chỉ khi chưa import các US:
pnpm run plane:import:history
pnpm run plane:sync:workitems
Remove-Item Env:PLANE_STORY_IDS
```

Chờ lệnh sync hoàn tất, không chạy các lệnh ghi Plane song song. Sau đó từ root:

```powershell
# Ghi riêng metadata E11; chỉ dùng khi tác vụ đã cho phép sync backlog:
node source/strategy/zalo-mini-app-2026-11-14/plane-e11.mjs --apply-metadata
# Đọc lại độc lập, không ghi:
node source/strategy/zalo-mini-app-2026-11-14/plane-e11.mjs
```

Importer hiện có chỉ lấy tên AC ngắn; bước metadata phục hồi **Acceptance Details**, owner `c0508g`, nhãn và ghi chú checkpoint. Vì vậy phải chạy lại sau lần sync chuẩn có cập nhật mô tả. Không sửa importer đang có thay đổi của công việc khác. Script dùng dependency dotenv đã cài trong app, không thêm dependency, không in khóa/API token.

`--local-test` kiểm AC/title/mapping và fixture giới hạn scope; **không thay API readback**. API readback kiểm parent/child, tên <80 ký tự, owner, nhãn, state, ngày, nội dung chi tiết và không có Module E11 trùng tên. HTTP 429 phải chờ Retry-After; lỗi mạng của POST khác không tự retry vì có thể đã ghi.

Ngày 14/11/2026 trên mọi item là checkpoint tạo backlog, không phải deadline phát triển. Không dùng lệnh này để đóng US hoặc ghi proof triển khai khi chưa có bằng chứng. Nếu cần đổi sang Epic native sau khi gói hỗ trợ, lập tác vụ chuyển type riêng, không đoán ID type.
