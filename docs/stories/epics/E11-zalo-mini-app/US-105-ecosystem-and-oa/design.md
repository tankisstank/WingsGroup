# US-105 — Design dự kiến

## Domain Model

Là khách WingsGroup, tôi muốn biết dịch vụ WingSide, WingsPass, WingsPlus, WingsCare, liên hệ đúng đội và đọc hướng dẫn chuẩn bị chuyến đi.

Tái sử dụng nội dung hệ sinh thái E09 và API projection được phép, không scrape/chụp website. OA là kênh chăm sóc, không authoritative store đơn hoặc quyền truy cập. Notification payload tối thiểu, token backend, audit không PII. MVP không làm chatbot AI, chiến dịch broadcast hay automation marketing đa tầng.

## Application Flow

Điều kiện đi trước: US-098, US-099, US-101, US-102. Phạm vi US-105 chỉ triển khai khi được chọn làm việc tiếp; không tự chạy các story phụ thuộc.

1. Hiển thị giới thiệu bốn dịch vụ từ nội dung được duyệt và luồng tư vấn đúng thương hiệu; không tự mở booking các dịch vụ này.
2. Kết nối OA theo quyền/liên kết đã xác minh; không ép quan tâm OA, không hứa tin miễn phí hoặc không giới hạn.
3. Định tuyến nhu cầu tới đúng dịch vụ/nhân viên trong phạm vi consent và site; không chia sẻ toàn bộ hồ sơ khách cho các brand.
4. Hiển thị hướng dẫn chuẩn bị và điều kiện dịch vụ; kiểm tra link/deep link theo chính sách nền tảng, không đẩy khách ra web thanh toán.
5. Gửi tin đúng ngữ cảnh/quota/mẫu được phép, có retry hữu hạn và chống trùng; OA lỗi vẫn xem trạng thái trên Mini App.

## Interface Contract

Theo hợp đồng được review trong US-097: input không tin cậy phải parse/validate; public query chỉ dữ liệu published; write phải kiểm tra identity, site, owner và trạng thái hợp lệ phía server. Không dùng CORS như bằng chứng đăng nhập. Không bỏ lỗi/validation website để hỗ trợ kênh Zalo.

Không ấn định route, tên Collection hoặc provider API trước discovery. Mọi đổi schema/multisite cần Codex consultation và migration/rollback plan; tái dùng helpers/services hiện có trước tạo lớp mới.

## Data Model và lưu trữ

Payload/PostgreSQL là nguồn nội dung bền vững; giao dịch/đối soát dùng nguồn authoritative được US-097 chốt. Redis chỉ cache/KV. Không nhân bản tour/giá giữa các kênh. Không lưu token/secret phía client hoặc raw PII trong log. Retention, consent và quyền chia sẻ dữ liệu theo US-098; không thu hộ chiếu.

## UI / Platform Impact

Một Mini App WingsGroup, WingsGo chủ lực; giữ website hiện tại tương thích. Xem public trước quyền; từ chối quyền không chặn nội dung không liên quan. Gửi form không giữ chỗ, quote/đơn khác payment và khác booking confirmation. Chưa đủ điều kiện Checkout thì không mở giá/đơn/thu tiền trên Mini App.

## Observability

Correlation ID, kênh, mã public, trạng thái và lỗi an toàn; không token, phone, raw body. Audit thay đổi nghiệp vụ có actor, site và phiên bản. Theo dõi lỗi/latency và quy trình phục hồi với owner cụ thể, không dùng thông báo OA làm sổ trạng thái.

## Alternatives Considered

1. Tái dùng nguyên API website: chỉ khi chứng minh tương thích site/auth/webview và projection; không mặc định.
2. Adapter kênh quanh shared queries/operations: ưu tiên tối thiểu, chờ US-097 xác nhận.
3. Booking service riêng: chỉ khi discovery chứng minh cần, không dựng trước.
4. App/database riêng mỗi brand: ngoài MVP; chỉ xem lại khi ranh giới pháp nhân/vận hành/dữ liệu đòi hỏi.

