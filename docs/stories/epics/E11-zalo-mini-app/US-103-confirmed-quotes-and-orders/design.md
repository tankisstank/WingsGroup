# US-103 — Design dự kiến

## Domain Model

Là nhân viên, tôi xác nhận khả năng phục vụ và báo giá trước; là khách, tôi biết số tiền/điều kiện phải đồng ý trước khi có thể đặt cọc.

Không chọn schema trước US-097 và review Codex. Có thể dùng tác vụ nhân viên thay real-time inventory nếu được owner nghiệp vụ xác nhận, nhưng phải định nghĩa hiệu lực và trách nhiệm khi nhà cung cấp thay đổi. PostgreSQL conditional update/transaction hoặc cơ chế tương đương đảm bảo atomicity; Redis/cache không quyết định điều kiện thu tiền. Đơn đã thanh toán giữ snapshot và audit, không xóa để rollback.

## Application Flow

Điều kiện đi trước: US-097, US-102. Phạm vi US-103 chỉ triển khai khi được chọn làm việc tiếp; không tự chạy các story phụ thuộc.

1. Ghi nhận nhân viên xác nhận chỗ/khả năng phục vụ với nguồn và thời hạn; không coi catalog còn lịch là tồn chỗ thực.
2. Tạo báo giá có phiên bản, tiền tệ, số khách, khoản bao gồm, đặt cọc, hạn dùng và điều kiện đổi hủy; khách phải đồng ý đúng phiên bản.
3. Chỉ chuyển đơn sang đủ điều kiện thanh toán khi báo giá và căn cứ chỗ còn hiệu lực; số tiền do server tính và khóa theo đơn.
4. Xử lý đồng thời đổi giá, hết hạn, hủy hoặc hai nhân viên cập nhật; từ chối quote cũ và không tạo nhiều đơn cho cùng lần chấp nhận.
5. Tách trạng thái nhu cầu, báo giá, đơn và giao dịch; thu tiền không tự xác nhận booking, tiền đến muộn cần kiểm tra/hoàn theo quy trình.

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

