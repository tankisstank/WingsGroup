# US-058 — Govern approved WingSide imagery

## Status

`retired` — Đã đóng theo chỉ đạo chủ dự án ngày **31/10/2026**.

Người dùng xác nhận US-058 và US-079 đã có US khác thay thế kèm proof, sau đó
chỉ đạo kiểm tra liên kết thay thế và vẫn đóng nếu chưa tìm được. Đây là quyết
định ngừng theo dõi backlog cũ; các cờ unit/integration/E2E/platform của US-058
giữ `0`, không ghi nhận một lần chạy test hoặc nghiệm thu bộ AC cũ.

## Đối chiếu US thay thế

- Chưa tìm được tài liệu trong workspace chỉ rõ US nào thay thế toàn bộ
  US-058. Không tự gán một mã successor.
- Bằng chứng liên quan: [US-055 validation](US-055-real-tour-why-travel/validation.md)
  có media acceptance của owner và production ship run R8;
  [US-057 overview](US-057-wingsside-journeys-v2/overview.md) ghi production
  delivery được stakeholder xác nhận ngày 31/07/2026. Phạm vi này không xác lập
  một chuỗi thay thế đầy đủ cho imagery governance của US-058.
- Sáu AC đã tồn tại trên Plane được giữ làm hồ sơ lịch sử và đóng cùng parent;
  không tạo AC mới hay đánh dấu các AC đó đã pass.

## Tracking

- Harness: `retired`; Plane: `Đã hủy`, ghi rõ lý do đóng backlog đã thay thế theo
  chỉ đạo owner. Ngày đóng 31/10/2026 được ghi trong biên bản; giữ nguyên ngày
  kế hoạch lịch sử trên Plane, không suy ra ngày triển khai imagery.
- Intake #174; biên bản chung:
  [US-058/US-079 retirement](../../../reviews/2026-10-31-us058-us079-retirement.md).
- Các audit ngày 24–26/10 ghi `planned` được giữ như lịch sử; quyết định ngày
  31/10 này thay thế kết luận giữ mở trước đó.
