# US-103 — Xác nhận chỗ và tạo đơn từ báo giá hiệu lực

## Phạm vi hiện hành — user duyệt 14/11/2026

**Sau phase 1 / Phase 2, chưa triển khai.** AC bên dưới được giữ cho phase sau, không chặn catalog/tư vấn OA giai đoạn 1.

Nguồn: `source/strategy/zalo-phase1-catalog-2026-11-14/decision.md`. Không giá ở DTO, mô tả, ảnh/banner hoặc share; không đơn/giữ chỗ/thanh toán. Bản tối thiểu chỉ mở OA, không form/phone/customer history. Design/execplan/validation và discovery cũ có customer/quote/payment là lịch sử hoặc yêu cầu phase sau; không dùng chúng làm gate phase 1. Không coi đồng ý phạm vi là nghiệm thu hoặc ủy quyền phát hành. Proof ứng dụng giữ 0/0/0/0.


## Status

planned

## Lane

high-risk

## Product Contract

Là nhân viên, tôi xác nhận khả năng phục vụ và báo giá trước; là khách, tôi biết số tiền/điều kiện phải đồng ý trước khi có thể đặt cọc.

Chỉ lập backlog ngày 14/11/2026; chưa code/tạo tài khoản/nộp duyệt/phát hành. Plane: **Kế hoạch**, owner tracking mặc định `c0508g`. Ngày start/target **2026-11-14** là checkpoint soạn backlog, không phải deadline triển khai; timeline và nhân sự chờ duyệt.

## Relevant Product Docs

- `source/strategy/zalo-mini-app-2026-11-14/analysis.md`
- `source/strategy/zalo-mini-app-2026-11-14/audit-disposition.md`
- `docs/stories/epics/E11-zalo-mini-app/overview.md`
- `source/strategy/19 Kiến trúc đề xuất nội bộ WingsTravel Payload.md`

## Dependencies

US-097, US-102

Đây là thứ tự kỹ thuật trong docs, không tự gán reviewer/dependency trên Plane.

## Acceptance Criteria

- Ghi nguồn xác nhận khả năng phục vụ
- Tạo báo giá có phiên bản và hạn dùng
- Chỉ mở thu tiền với đơn đủ điều kiện
- Chặn quote cũ và cập nhật cạnh tranh
- Tách trạng thái đơn, tiền và booking
- Chốt bảo vệ sức chứa giữa các kênh

## Acceptance Details

### AC1 — Ghi nguồn xác nhận khả năng phục vụ

Ghi nhận nhân viên xác nhận chỗ/khả năng phục vụ với nguồn và thời hạn; không coi catalog còn lịch là tồn chỗ thực.

### AC2 — Tạo báo giá có phiên bản và hạn dùng

Tạo báo giá có phiên bản, tiền tệ, số khách, khoản bao gồm, đặt cọc, hạn dùng và điều kiện đổi hủy; khách phải đồng ý đúng phiên bản.

### AC3 — Chỉ mở thu tiền với đơn đủ điều kiện

Chỉ chuyển đơn sang đủ điều kiện thanh toán khi báo giá và căn cứ chỗ còn hiệu lực; số tiền do server tính và khóa theo đơn.

### AC4 — Chặn quote cũ và cập nhật cạnh tranh

Xử lý đồng thời đổi giá, hết hạn, hủy hoặc hai nhân viên cập nhật; từ chối quote cũ và không tạo nhiều đơn cho cùng lần chấp nhận.

### AC5 — Tách trạng thái đơn, tiền và booking

Tách trạng thái nhu cầu, báo giá, đơn và giao dịch; thu tiền không tự xác nhận booking, tiền đến muộn cần kiểm tra/hoàn theo quy trình.

### AC6 — Chốt bảo vệ sức chứa giữa các kênh

Chốt nguồn tồn chỗ và cơ chế bảo vệ sức chứa giữa website/Mini App; nếu không giữ được, công khai điều kiện xác nhận và hoàn tiền, không hứa booking.

## Design Notes

Không chọn schema trước US-097 và review Codex. Có thể dùng tác vụ nhân viên thay real-time inventory nếu được owner nghiệp vụ xác nhận, nhưng phải định nghĩa hiệu lực và trách nhiệm khi nhà cung cấp thay đổi. PostgreSQL conditional update/transaction hoặc cơ chế tương đương đảm bảo atomicity; Redis/cache không quyết định điều kiện thu tiền. Đơn đã thanh toán giữ snapshot và audit, không xóa để rollback.

Chi tiết: `design.md`; thứ tự thực hiện: `execplan.md`; bằng chứng cần có: `validation.md`. Yêu cầu bổ sung từ review được ghi ở `audit-disposition.md`; AC ở overview là điều kiện nghiệm thu chính thức nếu design còn ở mức khung.

## Non-Goals

Không thay CMS, không tách app thương hiệu, không làm CRM đầy đủ/AI/eKYC/hộ chiếu; không deploy/publish hoặc gửi hồ sơ trong nhiệm vụ lập backlog này.

## Validation

- Unit state transitions và tính deposit/currency/rounding theo quy tắc kinh doanh được chốt.
- Integration PostgreSQL quote hết hạn/đổi phiên bản, double accept, concurrent staff, cancel-versus-payment.
- E2E nhân viên xác nhận→khách đồng ý→đủ điều kiện; trường hợp mất chỗ/hết hạn không có nút thu tiền.
- Hai khách tranh sức chứa cuối và website/Mini App đồng thời; mất chỗ trong lúc payment đang pending không báo booking thành công.

## Evidence

Chỉ có tài liệu yêu cầu ngày 14/11/2026. Chưa có bằng chứng triển khai. Harness unit/integration/E2E/platform = **0/0/0/0**; không dùng review tài liệu hoặc sync Plane làm proof sản phẩm.
