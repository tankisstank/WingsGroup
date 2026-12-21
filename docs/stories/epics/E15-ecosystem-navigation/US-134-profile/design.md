# US-134 — Thiết kế

Tạo /ho-so-nang-luc với mục lục neo, nội dung HTML, thông tin pháp nhân, năng lực, minh chứng và CTA MICE. Biên tập bản tải riêng theo dữ liệu web, ghi ngày phiên bản, ngôn ngữ, dung lượng. Liên kết từ sáu footer và menu Group. Dùng đúng bản đã duyệt.

## Điều chỉnh P1/P2 · Intake #239

Xuất tệp mới từ cùng phiên bản nội dung đã duyệt cho HTML. PDF gốc chỉ là nguồn biên tập. Đặt URL theo phiên bản, trỏ canonical bằng HTTP Link về trang HTML tương ứng. Trang nháp phải ẩn liên kết trên cả sáu site. Khi HTML đã công khai nhưng tệp thiếu, bị thu hồi hoặc lệch phiên bản, chỉ hiển thị bản đọc web.

So nội dung tệp bằng trích chữ và xem từng trang đã render. Kiểm tra chữ trong ảnh, metadata, email và số điện thoại. Thay tệp rồi thử tải qua cache cũ.

Trích chữ, chạy OCR và xem từng trang để phát hiện địa chỉ, hotline, email cũ và chứng nhận sai chủ thể. Thử đổi phiên bản, kiểm header, URL và nội dung tải từ cache nóng. Thử thu hồi riêng tệp rồi thu hồi HTML.

Xem [phạm vi và luồng liên site](../overview.md). Mọi sai lệch với PDF lấy giá trị web live theo đúng site và ngôn ngữ.
