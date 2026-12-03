# US-106 — Design dự kiến

## Domain Model

Là chủ sản phẩm và vận hành, tôi cần bằng chứng luồng khách thật, an toàn thanh toán/dữ liệu và hồ sơ đầy đủ trước khi quyết định nộp duyệt/phát hành.

Không đánh dấu Hoàn tất vì file nghiên cứu hoặc HTTP 200. Review trước đóng story và trước phát hành phải là Codex độc lập với đủ schema/API/test evidence. Với backend Oracle ARM64 phải theo runbooks hiện có, provenance/immutable image/native checks/performance gate; không restart shared services trong nhiệm vụ lập backlog này. Rollback frontend không rollback/xóa các giao dịch đã settle.

## Application Flow

Điều kiện đi trước: US-097, US-098, US-099, US-100, US-101, US-102, US-103, US-104, US-105. Phạm vi US-106 chỉ triển khai khi được chọn làm việc tiếp; không tự chạy các story phụ thuộc.

1. Chạy hành trình xem tour→xin quyền→nhu cầu→xác nhận→báo giá→đặt cọc→theo dõi trên Zalo iOS/Android thật, kèm các nhánh lỗi.
2. Đạt kiểm thử customer/site isolation, secret/PII, callback/idempotency, quote race và regression website; ghi rõ mọi phần chưa kiểm.
3. Đo hiệu suất cold/warm và mạng đại diện theo ngưỡng Zalo kiểm tra lại; lưu số đo, thiết bị, phiên bản và kế hoạch sửa/nộp lại.
4. Hoàn thiện checklist KYB, quyền, điều khoản, Checkout, nội dung và biên bản Codex release review; xử lý mọi finding trước đóng story.
5. Bàn giao runbook, đối soát/hoàn tiền, giám sát, rollback và QR/OA entry plan; nộp duyệt/publish/deploy chỉ sau ủy quyền riêng.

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

