# US-132 — Thiết kế

Dùng các đích công khai của E09 đã đối chiếu. Hiển thị site hiện tại, năm đích còn lại, mô tả dịch vụ và liên kết Group. Footer có liên kết HTML trực tiếp. Trên mobile đặt nút bên ngoài menu nội bộ. Giữ logo, hotline, đặt tour và tư vấn từng site.

## Điều chỉnh P1/P2/P3 · Intake #239

Dùng danh mục công khai E09 sau khi kiểm tra host và bản dịch. Chọn cùng locale đã xuất bản, tiếp đến EN cho khách quốc tế, cuối cùng bản mặc định công khai. Ghi nhãn ngôn ngữ đích ngay trong bảng. Dùng liên kết HTML thật. Ẩn hồ sơ nháp trên sáu site và ẩn dự án khi chưa có bài hợp lệ. Trước triển khai, ghi giới hạn độ trễ cache bằng giây cho từng lớp và cách làm mới theo đích trên mọi site, tách theo locale. Chỉ xem xét thêm collection sau tham vấn nếu danh mục hiện tại thiếu khả năng quản trị cần thiết.

Thử URL sâu, tên miền lạ, đích bị ẩn, bản nháp và cache nóng xen kẽ site. Đóng bằng Esc trả focus. Kiểm tra bộ chọn không che CTA hoặc làm dịch bố cục.

Chuẩn bị tự động hóa 120 ca từ US-132. Làm nóng cache sáu host, đổi URL, thu hồi bản dịch rồi ẩn đích. Đo thời gian tới khi mọi bộ chọn, footer và thẻ hết URL cũ so với giới hạn đã duyệt. Thử khôi phục, Back qua bfcache, Esc và tắt JS.

Xem [phạm vi và luồng liên site](../overview.md). Mọi sai lệch với PDF lấy giá trị web live theo đúng site và ngôn ngữ.
