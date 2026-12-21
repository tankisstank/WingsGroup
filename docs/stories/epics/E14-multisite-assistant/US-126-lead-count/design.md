# Thiết kế US-126

Là nhân viên, tôi muốn biết số lead mới và chưa phân loại được giao cho tôi để mở đúng danh sách xử lý.

- Hai preset new và trạng thái trống dùng cùng site và assignedTo từ phiên. Loại lead chưa giao, của đồng nghiệp và trạng thái no_answer khỏi hai nhóm.
- Đếm và URL dùng cùng định nghĩa preset. Thẻ chỉ có số, nhãn, thời điểm và link; lỗi truy vấn không biến thành số 0.
- Ngày nhận dùng createdAt và múi giờ vận hành đã xác nhận. Kiểm tra biên nửa đêm cùng bản ghi cũ trên SQLite và PostgreSQL.

[Hợp đồng API và luồng dữ liệu](../../../../../chatbot-design-20261209/docs/THIET-KE.md)
- Nhân viên mô tả nhu cầu bằng tiếng Việt, agent chọn preset hoặc hỏi lại bằng ngôn ngữ nghiệp vụ. Server dựng số đếm và link CMS trực tiếp, không gửi bản ghi hoặc số đếm sang model.
