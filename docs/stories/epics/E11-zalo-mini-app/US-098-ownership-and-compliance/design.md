# US-098 — Design dự kiến

## Domain Model

Là người phụ trách doanh nghiệp, tôi cần xác định pháp nhân, quyền thương hiệu và hồ sơ để Mini App chung có thể xin quyền, xét duyệt đúng dịch vụ.

Chỉ lưu trạng thái/xác nhận và liên kết kho bảo mật, không commit CCCD, giấy phép chứa PII hoặc secret. Các quyền doanh nghiệp/OA/Checkout phải có owner được chỉ định. Không suy diễn quan hệ giữa các văn bản pháp luật từ báo cáo nghiên cứu; cần đơn vị pháp lý xác nhận. Không thu hộ chiếu/eKYC trong MVP.

## Application Flow

Điều kiện đi trước: US-097. Phạm vi US-098 chỉ triển khai khi được chọn làm việc tiếp; không tự chạy các story phụ thuộc.

1. Xác nhận pháp nhân đứng tên, quyền dùng các thương hiệu và giấy phép đúng dịch vụ thực tế; không đồng nhất WingSide inbound với nội địa.
2. Kiểm tra OA đã xác thực, quyền quản trị, liên kết Mini App và nhu cầu cấp quyền; tạo tài khoản hoặc nộp hồ sơ chỉ khi được ủy quyền.
3. Chốt chế độ Checkout và provider từ tài liệu hiện hành, hợp đồng/phê duyệt thật; không mặc định đã được Zalo chấp thuận.
4. Soạn điều khoản, privacy và consent theo pháp nhân, mục đích, chia sẻ thương hiệu, retention/xóa; pháp lý xác nhận quy định áp dụng.
5. Lập checklist hồ sơ, quyền, phí và hạn mức OA với nguồn/ngày kiểm tra; thiếu hồ sơ không được biến thành cam kết ngày phát hành.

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

