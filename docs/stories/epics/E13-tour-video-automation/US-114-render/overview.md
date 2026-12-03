# US-114 — Dựng video bằng Remotion và phục hồi job gián đoạn

[E13 — Tự động tạo và hiển thị video hành trình tour](../overview.md). Pilot WingsGo tiếng Việt. Tiếp nhận ngày 09/11/2026. Đã nghiên cứu khả thi và cập nhật thiết kế sau review READY WITH CONDITIONS. Chưa có bằng chứng triển khai. Chưa cam kết lịch.

## Acceptance Criteria

- Chạy một tiến trình render và cô lập với worker xử lý lead
- Dựng video chặng tour theo phương án hình ảnh v5
- Phục hồi từ bước đã lưu và áp dụng thời hạn giữ file trung gian
- Hiển thị tiến độ, hỗ trợ hủy và phát hiện tiến trình treo
