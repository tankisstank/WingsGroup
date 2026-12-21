# US-136 — Kế hoạch thực hiện

Dự kiến 2027-01-06 đến 2027-01-08. Phụ thuộc US-132, US-134, US-135.

1. Hiện đúng dịch vụ theo ngữ cảnh và bỏ đích trùng hoặc ẩn.
2. Đo riêng từng site theo bốn tổ hợp đồng ý của khách.
3. Giữ liên kết hoạt động khi từ chối theo dõi hoặc chặn script.
4. Kiểm một thao tác sinh tối đa một sự kiện tương ứng. Kiểm tra payload và URL không chứa dữ liệu form, query riêng tư hoặc mã phiên. So sánh CTA chính trước và sau.
5. Thử nguồn/đích cùng đồng ý, chỉ nguồn, chỉ đích và cả hai từ chối. Quan sát request và URL. Mỗi site chỉ gửi sự kiện được phép một lần, form lỗi không tính thành công. Liên kết vẫn dùng được ở cả bốn ca.

Ghi kết quả và lỗi còn mở vào [phiếu kiểm chứng](validation.md).
