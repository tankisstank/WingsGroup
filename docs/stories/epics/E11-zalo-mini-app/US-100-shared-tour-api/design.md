# US-100 — Design dự kiến

## Domain Model

Là khách Mini App, tôi cần tìm tour theo điểm đến và ngày đi, xem chương trình/điều kiện từ cùng nguồn với website, không nhận dữ liệu giá hoặc lịch lỗi thời.

GET website /api/wingsgo/tour-catalog là điểm tham chiếu, không mặc định dùng trực tiếp vì phụ thuộc host và page configuration. Adapter xác định channel và site theo cấu hình trusted; CORS h5.zdn.vn chỉ kiểm soát trình duyệt, không chứng minh app. Public DTO allowlist, không mở quyền CMS REST toàn cục, không trả PII. Giá hiển thị không chứng minh còn chỗ; tạo quote luôn đọc lại authoritative state.

## Application Flow

Điều kiện đi trước: US-097. Phạm vi US-100 chỉ triển khai khi được chọn làm việc tiếp; không tự chạy các story phụ thuộc.

1. Tái sử dụng nguồn TourProducts, TourDepartures, DepartureVariants và nghiệp vụ catalog đã được kiểm tra; không nhân bản nguồn tour.
2. Lọc điểm đến, ngày khởi hành, phân trang và xem chi tiết chương trình, bao gồm/không gồm, điều kiện đổi hủy; chỉ nội dung được phép công khai.
3. Áp dụng tenant phía server, kiểm tra quan hệ tour–lịch và locale; giả host, site hoặc ID không làm lộ draft hay nội dung site khác.
4. Loại giá khỏi projection API khi chưa đủ Checkout, kể cả giá trong card, lịch, biến thể và rich text; không chỉ giấu bằng CSS.
5. Quy định freshness và invalidation theo nguồn; đối chiếu website–Mini App sau publish/đổi lịch/đổi giá và khi cache hoặc nguồn bị lỗi.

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

