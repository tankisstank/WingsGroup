# US-097 — Design dự kiến

## Domain Model

Là chủ sản phẩm, tôi cần biết nguồn dữ liệu và khả năng vận hành thật để chốt Mini App đặt dịch vụ khả thi, không làm lại CMS hoặc hứa chức năng chưa có.

Ưu tiên adapter kênh quanh shared queries Payload thay vì scrape website hoặc API CMS mở rộng quyền. Phải kiểm tra getCurrentSite/proxy của catalog và trust boundary lead hiện có. Nội dung, inventory và payment ledger có chủ nguồn khác nhau; ghi rõ nơi authoritative. Không biến nghiên cứu này thành CRM đầy đủ.

## Application Flow

Điều kiện đi trước: nghiên cứu và inventory repo. Phạm vi US-097 chỉ triển khai khi được chọn làm việc tiếp; không tự chạy các story phụ thuộc.

1. Kiểm kê CMS, API, tour, lịch và giá bằng bằng chứng đọc thật; phân biệt mã local, staging và production.
2. Xác minh CRM, xác nhận chỗ, cổng thanh toán, OA và người phụ trách; điểm chưa biết có người cung cấp bằng chứng.
3. So sánh dùng lại API, adapter dùng chung nghiệp vụ, service booking và app riêng; lưu review Codex trước chốt kiến trúc.
4. Chốt hợp đồng channel/site/customer, nguồn giá và state machine nhu cầu–báo giá–đơn–giao dịch; chưa quyết schema khi thiếu bằng chứng.
5. Lập dự toán và kế hoạch có giả định nhân sự, hồ sơ, phí OA và Checkout; chỉ cam kết lịch khi chủ sản phẩm phê duyệt.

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

