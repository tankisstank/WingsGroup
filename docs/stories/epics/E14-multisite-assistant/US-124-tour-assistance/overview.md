# US-124 — Trả lời khách về tour, dịch vụ và chính sách

## Status

in_progress

## Lane

high-risk

## Product Contract

Là khách xem tour, tôi muốn tra giá, dịch vụ và FAQ đúng tour rồi liên hệ tư vấn nếu thông tin chưa rõ.

## Acceptance Criteria

- Hiểu câu hỏi nối tiếp và tra đúng tour công khai đang xem
- Trích giá từ và dịch vụ bao gồm theo dữ liệu xuất bản
- Chuyển tư vấn khi thiếu căn cứ hoặc cần xác nhận chỗ

## Relevant Product Docs

[Epic E14](../overview.md) · [Thiết kế chi tiết](../../../../../chatbot-design-20261209/docs/THIET-KE.md)

## Validation

Tên tour mơ hồ trả tối đa ba lựa chọn. Không trả bản nháp, tour bị gỡ hoặc dữ liệu site khác. Giá có nhãn từ và tiền tệ. Câu hỏi vé máy bay dùng includes/excludes; nội dung FAQ có nguồn cùng site. Hai mục dịch vụ mâu thuẫn hoặc câu hỏi còn bốn chỗ theo ngày đưa tới form đúng site; khách chủ động gửi.

Hỏi về vé máy bay rồi hỏi “Còn trẻ em?”. Agent tra đúng tour và chính sách; khi thiếu nguồn thì chuyển tư vấn.

16/12/2026 · fb8e33d2 · Chrome đã xác nhận WingsGo trả lời về vé máy bay và giữ đúng tour khi khách hỏi tiếp về trẻ em. WingSide chuyển tư vấn khi thiếu giá. Cần kiểm tra lại khi có nhiều hội thoại đồng thời. Xem [biên bản kiểm thử](validation.md).
