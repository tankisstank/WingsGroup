# US-104 — Design dự kiến

## Domain Model

Là khách, tôi thanh toán đặt cọc qua Checkout được duyệt; là kế toán/vận hành, tôi có trạng thái và đối soát đáng tin kể cả callback lỗi hoặc lặp.

Callback authentication và bảo vệ secret theo API/chế độ thật, không đoán tên chữ ký/headers. Idempotency phải bảo vệ cả khởi tạo giao dịch và settle; unique scope provider/merchant/transaction phải được review. Lock/expiry không thể bao trùm cuộc gọi mạng dài; mô hình intent/result và recovery được xác định trước implement. OA gửi lại không tạo charge. Không tự chuyển sang chuyển khoản/checkout website để né SDK.

## Application Flow

Điều kiện đi trước: US-098, US-101, US-103. Phạm vi US-104 chỉ triển khai khi được chọn làm việc tiếp; không tự chạy các story phụ thuộc.

1. Tích hợp chế độ Checkout/provider được chấp thuận, khai báo phương thức đúng; chặn thu tiền nếu đơn hoặc phê duyệt chưa hợp lệ.
2. Khởi tạo giao dịch từ snapshot đơn phía server, kiểm tra tiền tệ/số tiền/chủ đơn; client sửa giá hoặc kết quả không cập nhật thanh toán.
3. Xác minh callback/notify theo hợp đồng provider, chống replay, xử lý trùng và out-of-order bằng transaction/unique key bền vững.
4. Đối soát giao dịch pending/mất callback/sai số tiền/tiền đến muộn; chỉ báo đã trả tiền từ bằng chứng server, không từ popup thành công.
5. Kiểm thử hủy, thất bại, timeout, charge trùng và hoàn tiền; có owner, audit, cảnh báo và quy trình xử lý, không xóa ledger để rollback.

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

