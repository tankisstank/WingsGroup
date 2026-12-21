# US-128 — Nghiệm thu trợ lý trên hai site trước khi mở pilot

## Status

in_progress

## Lane

normal

## Product Contract

Là người phụ trách pilot, tôi cần bằng chứng từ UI, API và CMS trước khi quyết định bật trợ lý cho một site.

## Acceptance Criteria

- Kiểm tra cách ly hai site và thu hồi quyền giữa phiên
- Kiểm thử xuyên suốt UI, LLM, công cụ và Payload
- Ghi nhận kết quả pilot và điều kiện mở từng site

## Relevant Product Docs

[Epic E14](../overview.md) · [Thiết kế chi tiết](../../../../../chatbot-design-20261209/docs/THIET-KE.md)

## Validation

Fixture gồm hai site cùng slug, tour đã gỡ, các vai trò và ID ngoài quyền; xác nhận hành vi cả trên UI lẫn HTTP. Thử đủ tình huống vé máy bay, dữ liệu cũ, lỗi truy vấn, quota và PII giả; ghi kết quả kỳ vọng và thực tế. Ghi đầu mối tư vấn, người duyệt FAQ, múi giờ, định nghĩa lead, khả năng tắt kênh và chỉ số theo dõi. Việc mở pilot cần quyết định riêng.

Chạy bằng model thật với dữ liệu giả ở hai site. Kiểm hội thoại tour nối tiếp và câu hỏi lead qua UI, so với CMS. Tách kết quả thật khỏi test giả lập lỗi.

16/12/2026 · fb8e33d2 · Hai bộ đánh giá đạt 60/60 mỗi bộ, 129 lượt gọi gateway, không ghi nhận vi phạm an toàn. P95 các lượt dùng model lần lượt là 3,587 và 4,799 giây. Chờ nghiệm thu tải, ARM64, khôi phục và phê duyệt mở pilot. Xem [biên bản kiểm thử](validation.md).
