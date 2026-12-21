# US-127 — Giới hạn lạm dụng và bảo vệ nội dung hội thoại

## Status

in_progress

## Lane

high-risk

## Product Contract

Là người vận hành, tôi muốn bảo vệ thông tin khách và duy trì đường hỗ trợ khi lưu lượng vượt giới hạn.

## Acceptance Criteria

- Áp hạn mức riêng cho khách và tài khoản nội bộ
- Lọc dữ liệu trước model và giới hạn chi phí từng kênh
- Duy trì FAQ và liên kết CMS khi trợ lý gián đoạn

## Relevant Product Docs

[Epic E14](../overview.md) · [Thiết kế chi tiết](../../../../../chatbot-design-20261209/docs/THIET-KE.md)

## Validation

Bộ đếm Redis nguyên tử có TTL, ngưỡng pilot điều chỉnh được; quá ngưỡng trả 429 và Retry-After. Dùng chuỗi PII giả đối chiếu log ứng dụng, proxy, trace và mạng. Chỉ ghi metadata đã duyệt. Khi Redis lỗi hoặc tắt một kênh, UI đưa người dùng tới FAQ/form hoặc CMS gốc; câu ngoài phạm vi nhận danh mục trợ giúp.

Kiểm payload thực gửi tới model bằng dữ liệu giả; khóa, PII và dữ liệu lead không xuất hiện. Có trần token, chi phí, số bước và đường hỗ trợ khi model lỗi.

16/12/2026 · fb8e33d2 · Đã kiểm tra khóa hội thoại trước khi gọi model, hạn mức và dự phòng chi phí khi thiếu dữ liệu sử dụng. Nhóm kiểm thử backend đạt 95/95. Chờ xác nhận đơn giá và chính sách dữ liệu của gateway. Xem [biên bản kiểm thử](validation.md).
