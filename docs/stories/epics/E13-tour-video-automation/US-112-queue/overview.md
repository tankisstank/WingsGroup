# US-112 — Lưu job khi chương trình tour thay đổi

[E13 — Tự động tạo và hiển thị video hành trình tour](../overview.md). Pilot WingsGo tiếng Việt. Tiếp nhận ngày 09/11/2026. Đã nghiên cứu khả thi và cập nhật thiết kế sau review READY WITH CONDITIONS. Chưa có bằng chứng triển khai. Chưa cam kết lịch.

## Acceptance Criteria

- Phân biệt thay đổi chương trình với giá, tồn chỗ và ngày khởi hành
- Ghi snapshot và job nguyên tử, kiểm tra migration và rollback
- Gộp autosave và vô hiệu phiên bản cũ đúng site, ngôn ngữ và biến thể
- Tạo job có giới hạn cho tour hiện có theo lệnh người vận hành
