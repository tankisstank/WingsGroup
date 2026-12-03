# US-102 — Design dự kiến

## Domain Model

Là khách, tôi muốn gửi nhu cầu tour, nhận mã tiếp nhận và biết nhân viên đang xử lý; là nhân viên, tôi cần hàng đợi theo đúng dịch vụ và quyền phụ trách.

Lead hiện tại là cơ sở tham khảo, chưa chứng minh có authenticated customer history. Phân biệt public receipt và staff-only notes; không đưa ghi chú nội bộ/PII thừa vào API khách. Giữ nguồn channel=zalo, service/site và attribution tối thiểu, có retention và audit. Không dùng mã tiếp nhận tuần tự làm secret truy cập.

## Application Flow

Điều kiện đi trước: US-099, US-100, US-101. Phạm vi US-102 chỉ triển khai khi được chọn làm việc tiếp; không tự chạy các story phụ thuộc.

1. Nhận nhu cầu với tour/lịch, số khách, liên hệ và consent tối thiểu; backend kiểm tra dữ liệu và lưu bền vững trước báo thành công.
2. Hiển thị mã và trạng thái đã tiếp nhận, đang tư vấn, chờ xác nhận hoặc kết thúc; không ghi đã giữ chỗ sau gửi form.
3. Tái sử dụng triage phù hợp, có nhân viên phụ trách, lịch sử chuyển trạng thái và routing dịch vụ; người không có quyền không thao tác được.
4. Chống gửi trùng khi retry/double tap, chống spam theo kênh mà không vô hiệu hóa validation, Turnstile hoặc trust boundary của website.
5. Cho khách xem trạng thái của chính mình; OA lỗi không mất nhu cầu và có đường hỗ trợ khi chưa nhận phản hồi.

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

