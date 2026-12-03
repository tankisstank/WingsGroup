# US-101 — Design dự kiến

## Domain Model

Là khách, tôi chỉ chia sẻ số điện thoại khi muốn liên hệ/đặt dịch vụ và chỉ có thể xem dữ liệu cá nhân của chính mình.

Phone token và phone number không được coi là bằng chứng đủ cho mọi identity/session claim; xác minh app/audience và định danh theo cơ chế Zalo được review trong US-097. Tránh tài khoản CMS cho khách, tránh overrideAccess bỏ ownership. Liên kết tài khoản website nếu có là phạm vi riêng với xác minh rõ ràng, không merge tự động.

## Application Flow

Điều kiện đi trước: US-097, US-098. Phạm vi US-101 chỉ triển khai khi được chọn làm việc tiếp; không tự chạy các story phụ thuộc.

1. Xin quyền số điện thoại sau giải thích mục đích trong hành động cần thiết; từ chối hoặc hủy vẫn xem nội dung public.
2. Xác minh danh tính Zalo và exchange token qua backend theo tài liệu hiện hành; token giả, hết hạn hoặc dùng lại không được cấp phiên.
3. Dùng phiên xác thực qua header tương thích webview, có hết hạn/thu hồi; không phụ thuộc cookie website hoặc tin user ID phía client.
4. Kiểm tra chủ sở hữu và site trên mọi API nhu cầu/đơn; khách A không đọc/sửa bản ghi khách B dù thay ID, site hoặc channel.
5. Giữ secret ở backend, hạn chế lạm dụng và che token/PII trong log; không tự gộp tài khoản theo số điện thoại hoặc chia sẻ liên thương hiệu.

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

