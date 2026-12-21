# US-136 — Thiết kế

Hiển thị tối đa hai gợi ý sau CTA chính theo bảng của Epic. Ghi sự kiện theo cơ chế đồng ý hiện có với site nguồn, site đích, vị trí và locale. Tách lượt nhấp, lượt tải và gửi yêu cầu thành công.

## Điều chỉnh P1/P2 · Intake #239

Chỉ gợi ý từ tuyến trang hoặc trường CMS đã xác định. Khi thiếu tín hiệu, đang yêu cầu bồi thường hoặc đích bị ẩn, bỏ thẻ tương ứng. Đợt đầu đo lượt nhấp tại nguồn, tải hồ sơ và gửi thành công tại nơi phát sinh, theo đồng ý riêng của từng site. Báo cáo riêng từng site, để trống quy kết liên miền. Loại mã nối phiên và dữ liệu cá nhân khỏi URL chuyển site.

Kiểm một thao tác sinh tối đa một sự kiện tương ứng. Kiểm tra payload và URL không chứa dữ liệu form, query riêng tư hoặc mã phiên. So sánh CTA chính trước và sau.

Thử nguồn/đích cùng đồng ý, chỉ nguồn, chỉ đích và cả hai từ chối. Quan sát request và URL. Mỗi site chỉ gửi sự kiện được phép một lần, form lỗi không tính thành công. Liên kết vẫn dùng được ở cả bốn ca.

Xem [phạm vi và luồng liên site](../overview.md). Mọi sai lệch với PDF lấy giá trị web live theo đúng site và ngôn ngữ.
