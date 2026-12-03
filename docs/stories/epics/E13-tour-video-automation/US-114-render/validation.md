# US-114 — Kế hoạch kiểm chứng

Khởi chạy hai worker, ngắt một lần giữa render và một lần sau khi đã có MP4. Kiểm tra tiến trình, file khôi phục và phiên bản kết quả.

[Tiêu chí nghiệm thu](overview.md)

Trạng thái khi đăng ký: chưa chạy các phép kiểm trên.

## Kiểm tra cục bộ ngày 30/11/2026

Composition nhận props và đã dựng đủ 9 cảnh từ dữ liệu mẫu Nhật v5. MP4 H.264 1280×720, 30 fps, 2160 frame, 72 giây qua giải mã FFmpeg. Đã chạy worker từ job PostgreSQL đến MP4 nội bộ bằng fixture khác.

[Bằng chứng vận hành E13](../../../../../e13-tour-video/LOCAL-ACCEPTANCE.md)
