# US-099 — Design dự kiến

## Domain Model

Là khách Zalo, tôi muốn mở một Mini App WingsGroup và đi ngay tới tìm tour WingsGo, không phải đăng nhập hay xin quyền trước khi xem.

Frontend Zalo riêng, không thay theme/route website. API contract lấy từ US-097/100; khách vào từ QR/deep link chỉ nhận mã public đã kiểm tra, không token/PII trong URL. Chế độ thương mại do backend xác nhận, không chỉ ẩn nút ở UI. US-098 phải đủ quyền trước khi dùng tài khoản/app thật.

## Application Flow

Điều kiện đi trước: US-097. Phạm vi US-099 chỉ triển khai khi được chọn làm việc tiếp; không tự chạy các story phụ thuộc.

1. Xây shell React/TypeScript dùng SDK Zalo và ZaUI, điều hướng WingsGo chủ lực cùng bốn dịch vụ khác trong một app.
2. Cho phép xem nội dung trước đăng nhập hoặc cấp quyền; từ chối quyền vẫn duyệt tour và đọc điều kiện bình thường.
3. Giữ trạng thái lọc khi quay lại, xử lý deep link sai, loading, rỗng, mạng lỗi và retry không tạo hành động trùng.
4. Bảo đảm safe area, cỡ chữ, tương phản, focus và trình đọc màn hình trên Zalo iOS/Android; không nhúng website để giả Mini App.
5. Chặn giá và hành động đặt/thu tiền khi Checkout chưa đủ điều kiện; không tự phát hành bản tư vấn thay phạm vi đặt dịch vụ.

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

