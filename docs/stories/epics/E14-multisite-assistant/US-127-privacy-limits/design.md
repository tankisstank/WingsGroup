# Thiết kế US-127

Là người vận hành, tôi muốn bảo vệ thông tin khách và duy trì đường hỗ trợ khi lưu lượng vượt giới hạn.

- Bộ đếm Redis nguyên tử có TTL, ngưỡng pilot điều chỉnh được; quá ngưỡng trả 429 và Retry-After.
- Dùng chuỗi PII giả đối chiếu log ứng dụng, proxy, trace và mạng. Chỉ ghi metadata đã duyệt.
- Khi Redis lỗi hoặc tắt một kênh, UI đưa người dùng tới FAQ/form hoặc CMS gốc; câu ngoài phạm vi nhận danh mục trợ giúp.

[Hợp đồng API và luồng dữ liệu](../../../../../chatbot-design-20261209/docs/THIET-KE.md)
- Kiểm payload thực gửi tới model bằng dữ liệu giả; khóa, PII và dữ liệu lead không xuất hiện. Có trần token, chi phí, số bước và đường hỗ trợ khi model lỗi.
