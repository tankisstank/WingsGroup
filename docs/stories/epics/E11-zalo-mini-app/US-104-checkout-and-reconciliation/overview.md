# US-104 — Thu đặt cọc qua Checkout và đối soát giao dịch

## Phạm vi hiện hành — user duyệt 14/11/2026

**Sau phase 1 / Phase 2, chưa triển khai.** AC bên dưới được giữ cho phase sau, không chặn catalog/tư vấn OA giai đoạn 1.

Nguồn: `source/strategy/zalo-phase1-catalog-2026-11-14/decision.md`. Không giá ở DTO, mô tả, ảnh/banner hoặc share; không đơn/giữ chỗ/thanh toán. Bản tối thiểu chỉ mở OA, không form/phone/customer history. Design/execplan/validation và discovery cũ có customer/quote/payment là lịch sử hoặc yêu cầu phase sau; không dùng chúng làm gate phase 1. Không coi đồng ý phạm vi là nghiệm thu hoặc ủy quyền phát hành. Proof ứng dụng giữ 0/0/0/0.


## Status

planned

## Lane

high-risk

## Product Contract

Là khách, tôi thanh toán đặt cọc qua Checkout được duyệt; là kế toán/vận hành, tôi có trạng thái và đối soát đáng tin kể cả callback lỗi hoặc lặp.

Chỉ lập backlog ngày 14/11/2026; chưa code/tạo tài khoản/nộp duyệt/phát hành. Plane: **Kế hoạch**, owner tracking mặc định `c0508g`. Ngày start/target **2026-11-14** là checkpoint soạn backlog, không phải deadline triển khai; timeline và nhân sự chờ duyệt.

## Relevant Product Docs

- `source/strategy/zalo-mini-app-2026-11-14/analysis.md`
- `source/strategy/zalo-mini-app-2026-11-14/audit-disposition.md`
- `docs/stories/epics/E11-zalo-mini-app/overview.md`
- `source/strategy/19 Kiến trúc đề xuất nội bộ WingsTravel Payload.md`

## Dependencies

US-098, US-101, US-103

Đây là thứ tự kỹ thuật trong docs, không tự gán reviewer/dependency trên Plane.

## Acceptance Criteria

- Tích hợp Checkout được chấp thuận
- Khởi tạo giao dịch từ snapshot server
- Xác minh callback và chống trùng bền vững
- Đối soát pending, sai tiền và tiền đến muộn
- Kiểm thử hủy, timeout và hoàn tiền
- Ràng buộc merchant và nhiều payment attempt
- Phân quyền và đối soát refund độc lập

## Acceptance Details

### AC1 — Tích hợp Checkout được chấp thuận

Tích hợp chế độ Checkout/provider được chấp thuận, khai báo phương thức đúng; chặn thu tiền nếu đơn hoặc phê duyệt chưa hợp lệ.

### AC2 — Khởi tạo giao dịch từ snapshot server

Khởi tạo giao dịch từ snapshot đơn phía server, kiểm tra tiền tệ/số tiền/chủ đơn; client sửa giá hoặc kết quả không cập nhật thanh toán.

### AC3 — Xác minh callback và chống trùng bền vững

Xác minh callback/notify theo hợp đồng provider, chống replay, xử lý trùng và out-of-order bằng transaction/unique key bền vững.

### AC4 — Đối soát pending, sai tiền và tiền đến muộn

Đối soát giao dịch pending/mất callback/sai số tiền/tiền đến muộn; chỉ báo đã trả tiền từ bằng chứng server, không từ popup thành công.

### AC5 — Kiểm thử hủy, timeout và hoàn tiền

Kiểm thử hủy, thất bại, timeout, charge trùng và hoàn tiền; có owner, audit, cảnh báo và quy trình xử lý, không xóa ledger để rollback.

### AC6 — Ràng buộc merchant và nhiều payment attempt

Ràng buộc merchant/môi trường/order/amount/currency; cùng khóa khác payload bị từ chối, nhiều lần thanh toán một đơn thành ngoại lệ đối soát.

### AC7 — Phân quyền và đối soát refund độc lập

Phân quyền hoàn toàn phần/một phần, không vượt tiền đã thu hợp lệ; refund có idempotency, xác nhận provider và đối soát độc lập.

## Design Notes

Callback authentication và bảo vệ secret theo API/chế độ thật, không đoán tên chữ ký/headers. Idempotency phải bảo vệ cả khởi tạo giao dịch và settle; unique scope provider/merchant/transaction phải được review. Lock/expiry không thể bao trùm cuộc gọi mạng dài; mô hình intent/result và recovery được xác định trước implement. OA gửi lại không tạo charge. Không tự chuyển sang chuyển khoản/checkout website để né SDK.

Chi tiết: `design.md`; thứ tự thực hiện: `execplan.md`; bằng chứng cần có: `validation.md`. Yêu cầu bổ sung từ review được ghi ở `audit-disposition.md`; AC ở overview là điều kiện nghiệm thu chính thức nếu design còn ở mức khung.

## Non-Goals

Không thay CMS, không tách app thương hiệu, không làm CRM đầy đủ/AI/eKYC/hộ chiếu; không deploy/publish hoặc gửi hồ sơ trong nhiệm vụ lập backlog này.

## Validation

- Unit signature fixtures, state machine, duplicate event, amount/currency mismatch.
- Integration provider sandbox và PostgreSQL crash-between-write, concurrent duplicate, out-of-order, replay, delayed settlement/refund.
- E2E quote đủ điều kiện→Checkout→server verify→khách thấy kết quả; failure/cancel/pending và đối soát sau restart.
- Cùng idempotency key khác payload, timeout sau provider create, crash/retry, hai payment thành công một order; refund vượt số tiền, trùng hoặc pending.

## Evidence

Chỉ có tài liệu yêu cầu ngày 14/11/2026. Chưa có bằng chứng triển khai. Harness unit/integration/E2E/platform = **0/0/0/0**; không dùng review tài liệu hoặc sync Plane làm proof sản phẩm.
