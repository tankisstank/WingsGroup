# Thiết kế US-124

Là khách xem tour, tôi muốn tra giá, dịch vụ và FAQ đúng tour rồi liên hệ tư vấn nếu thông tin chưa rõ.

- Tên tour mơ hồ trả tối đa ba lựa chọn. Không trả bản nháp, tour bị gỡ hoặc dữ liệu site khác.
- Giá có nhãn từ và tiền tệ. Câu hỏi vé máy bay dùng includes/excludes; nội dung FAQ có nguồn cùng site.
- Hai mục dịch vụ mâu thuẫn hoặc câu hỏi còn bốn chỗ theo ngày đưa tới form đúng site; khách chủ động gửi.

[Hợp đồng API và luồng dữ liệu](../../../../../chatbot-design-20261209/docs/THIET-KE.md)
- Hỏi về vé máy bay rồi hỏi “Còn trẻ em?”. Agent tra đúng tour và chính sách; khi thiếu nguồn thì chuyển tư vấn.
