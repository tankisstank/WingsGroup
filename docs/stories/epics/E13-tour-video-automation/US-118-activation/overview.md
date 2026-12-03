# US-118 — Kiểm chứng pipeline trước khi kích hoạt video tour

[E13 — Tự động tạo và hiển thị video hành trình tour](../overview.md). Pilot WingsGo tiếng Việt. Tiếp nhận ngày 09/11/2026. Đã nghiên cứu khả thi và cập nhật thiết kế sau review READY WITH CONDITIONS. Chưa có bằng chứng triển khai. Chưa cam kết lịch.

## Acceptance Criteria

- Kiểm tra đồng thời, rollback và phục hồi trên PostgreSQL
- Đo thời gian render và tài nguyên trên máy đích theo runbook
- Kiểm tra giao diện terminal trên Windows và qua SSH trên Linux
- Đối chiếu quyền kênh, giấy phép và review trước kích hoạt
