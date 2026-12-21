# US-136 — Kiểm chứng

Chưa thực hiện. Ghi ngày, phiên bản, nguồn, kết quả thực tế và đường dẫn bằng chứng từng mục.

- [ ] Hiện đúng dịch vụ theo ngữ cảnh và bỏ đích trùng hoặc ẩn
- [ ] Đo riêng từng site theo bốn tổ hợp đồng ý của khách
- [ ] Giữ liên kết hoạt động khi từ chối theo dõi hoặc chặn script

Kiểm một thao tác sinh tối đa một sự kiện tương ứng. Kiểm tra payload và URL không chứa dữ liệu form, query riêng tư hoặc mã phiên. So sánh CTA chính trước và sau.

Thử nguồn/đích cùng đồng ý, chỉ nguồn, chỉ đích và cả hai từ chối. Quan sát request và URL. Mỗi site chỉ gửi sự kiện được phép một lần, form lỗi không tính thành công. Liên kết vẫn dùng được ở cả bốn ca.
