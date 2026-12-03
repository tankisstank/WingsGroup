# US-112 — Kế hoạch kiểm chứng

Sửa giá, sửa thứ tự chặng và autosave liên tiếp. Mô phỏng lỗi giữa giao dịch, rồi kiểm số job và phiên bản được chọn sau phục hồi.

[Tiêu chí nghiệm thu](overview.md)

Trạng thái khi đăng ký: chưa chạy các phép kiểm trên.

## Kiểm tra cục bộ ngày 30/11/2026

Kiểm thử Payload 3.84.1 với PostgreSQL 17 cục bộ đã chứng minh rollback, gộp nội dung trùng, vô hiệu lease cũ, một worker nhận job và tách hàng đợi khỏi lead. Lệnh seed tạo job cho một tour theo ID và phát lại cùng command ID.

[Bằng chứng vận hành E13](../../../../../e13-tour-video/LOCAL-ACCEPTANCE.md)
