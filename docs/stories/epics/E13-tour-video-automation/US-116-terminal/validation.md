# US-116 — Kế hoạch kiểm chứng

Gửi lại cùng commandId sau khi mất phản hồi. Kiểm tra lệnh thực hiện một lần, log che bí mật, pause và cancel đúng phạm vi.

[Tiêu chí nghiệm thu](overview.md)

Trạng thái khi đăng ký: chưa chạy các phép kiểm trên.

## Kiểm tra cục bộ ngày 30/11/2026

Đã xác minh CLI preview mở đúng đường dẫn tới MP4 theo job trên Windows. Đã chạy năm chế độ terminal qua SSH đến Linux container, với controller mô phỏng; lệnh kết thúc exit 0. Controller PostgreSQL có kiểm thử riêng cho replay, lease và quyền.

[Bằng chứng vận hành E13](../../../../../e13-tour-video/LOCAL-ACCEPTANCE.md)
