# Thiết kế US-125

Là editor hoặc nhân viên, tôi muốn biết cách cấu hình, thêm hoặc sửa tour và kiểm tra trạng thái tour mình được xem.

- Trả bước có sẵn, ngày rà soát và link đúng quyền từ danh mục cấu hình, tour và lead; việc ghi diễn ra qua CMS.
- Tra số liệu và trạng thái tour bằng danh tính hiện tại, đúng site; trường nào chưa có nguồn thì ghi rõ.
- Câu không dấu hoặc có nhiều cách hiểu dẫn đến lựa chọn; giao diện dùng được bằng bàn phím và báo lỗi dễ nhận biết.

[Hợp đồng API và luồng dữ liệu](../../../../../chatbot-design-20261209/docs/THIET-KE.md)
- Từ màn hình sửa tour, hỏi “Tour này đã xuất bản chưa?”; agent tự chọn công cụ, hiển thị trạng thái và thời điểm. Đổi tour hoặc site phải truy vấn lại theo quyền.
