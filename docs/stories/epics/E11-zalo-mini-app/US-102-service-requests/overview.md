# US-102 — Tiếp nhận nhu cầu và theo dõi trạng thái xử lý

## Phạm vi hiện hành — user duyệt 14/11/2026

**Sau phase 1 / Phase 2, chưa triển khai.** AC bên dưới được giữ cho phase sau, không chặn catalog/tư vấn OA giai đoạn 1.

Nguồn: `source/strategy/zalo-phase1-catalog-2026-11-14/decision.md`. Không giá ở DTO, mô tả, ảnh/banner hoặc share; không đơn/giữ chỗ/thanh toán. Bản tối thiểu chỉ mở OA, không form/phone/customer history. Design/execplan/validation và discovery cũ có customer/quote/payment là lịch sử hoặc yêu cầu phase sau; không dùng chúng làm gate phase 1. Không coi đồng ý phạm vi là nghiệm thu hoặc ủy quyền phát hành. Proof ứng dụng giữ 0/0/0/0.


## Status

planned

## Lane

high-risk

## Product Contract

Là khách, tôi muốn gửi nhu cầu tour, nhận mã tiếp nhận và biết nhân viên đang xử lý; là nhân viên, tôi cần hàng đợi theo đúng dịch vụ và quyền phụ trách.

Chỉ lập backlog ngày 14/11/2026; chưa code/tạo tài khoản/nộp duyệt/phát hành. Plane: **Kế hoạch**, owner tracking mặc định `c0508g`. Ngày start/target **2026-11-14** là checkpoint soạn backlog, không phải deadline triển khai; timeline và nhân sự chờ duyệt.

## Relevant Product Docs

- `source/strategy/zalo-mini-app-2026-11-14/analysis.md`
- `source/strategy/zalo-mini-app-2026-11-14/audit-disposition.md`
- `docs/stories/epics/E11-zalo-mini-app/overview.md`
- `source/strategy/19 Kiến trúc đề xuất nội bộ WingsTravel Payload.md`

## Dependencies

US-099, US-100, US-101

Đây là thứ tự kỹ thuật trong docs, không tự gán reviewer/dependency trên Plane.

## Acceptance Criteria

- Lưu nhu cầu và consent trước xác nhận
- Phân biệt tiếp nhận với giữ chỗ
- Định tuyến và phân quyền hàng đợi
- Chống spam và gửi trùng theo kênh
- Cho khách tra cứu khi OA bị lỗi
- Bảo vệ ghi chú nội bộ và referral

## Acceptance Details

### AC1 — Lưu nhu cầu và consent trước xác nhận

Nhận nhu cầu với tour/lịch, số khách, liên hệ và consent tối thiểu; backend kiểm tra dữ liệu và lưu bền vững trước báo thành công.

### AC2 — Phân biệt tiếp nhận với giữ chỗ

Hiển thị mã và trạng thái đã tiếp nhận, đang tư vấn, chờ xác nhận hoặc kết thúc; không ghi đã giữ chỗ sau gửi form.

### AC3 — Định tuyến và phân quyền hàng đợi

Tái sử dụng triage phù hợp, có nhân viên phụ trách, lịch sử chuyển trạng thái và routing dịch vụ; người không có quyền không thao tác được.

### AC4 — Chống spam và gửi trùng theo kênh

Chống gửi trùng khi retry/double tap, chống spam theo kênh mà không vô hiệu hóa validation, Turnstile hoặc trust boundary của website.

### AC5 — Cho khách tra cứu khi OA bị lỗi

Cho khách xem trạng thái của chính mình; OA lỗi không mất nhu cầu và có đường hỗ trợ khi chưa nhận phản hồi.

### AC6 — Bảo vệ ghi chú nội bộ và referral

Tách ghi chú nội bộ khỏi trạng thái khách; thực thi retention/consent và không lộ lịch sử sang brand nhận chuyển tiếp.

## Design Notes

Lead hiện tại là cơ sở tham khảo, chưa chứng minh có authenticated customer history. Phân biệt public receipt và staff-only notes; không đưa ghi chú nội bộ/PII thừa vào API khách. Giữ nguồn channel=zalo, service/site và attribution tối thiểu, có retention và audit. Không dùng mã tiếp nhận tuần tự làm secret truy cập.

Chi tiết: `design.md`; thứ tự thực hiện: `execplan.md`; bằng chứng cần có: `validation.md`. Yêu cầu bổ sung từ review được ghi ở `audit-disposition.md`; AC ở overview là điều kiện nghiệm thu chính thức nếu design còn ở mức khung.

## Non-Goals

Không thay CMS, không tách app thương hiệu, không làm CRM đầy đủ/AI/eKYC/hộ chiếu; không deploy/publish hoặc gửi hồ sơ trong nhiệm vụ lập backlog này.

## Validation

- E2E gửi→reload→tra cứu→staff triage→khách thấy trạng thái, ít nhất hai khách và hai role nhân viên.
- Integration persistence failure/timeout/retry/double submit, validation, anti-spam, notification failure.
- Regression lead website và phân quyền triage; log không chứa raw phone hoặc request body.

## Evidence

Chỉ có tài liệu yêu cầu ngày 14/11/2026. Chưa có bằng chứng triển khai. Harness unit/integration/E2E/platform = **0/0/0/0**; không dùng review tài liệu hoặc sync Plane làm proof sản phẩm.
