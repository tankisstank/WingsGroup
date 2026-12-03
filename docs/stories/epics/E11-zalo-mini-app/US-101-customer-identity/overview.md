# US-101 — Xác thực khách và xin số điện thoại đúng ngữ cảnh

## Phạm vi hiện hành — user duyệt 14/11/2026

**Sau phase 1 / Phase 2, chưa triển khai.** AC bên dưới được giữ cho phase sau, không chặn catalog/tư vấn OA giai đoạn 1.

Nguồn: `source/strategy/zalo-phase1-catalog-2026-11-14/decision.md`. Không giá ở DTO, mô tả, ảnh/banner hoặc share; không đơn/giữ chỗ/thanh toán. Bản tối thiểu chỉ mở OA, không form/phone/customer history. Design/execplan/validation và discovery cũ có customer/quote/payment là lịch sử hoặc yêu cầu phase sau; không dùng chúng làm gate phase 1. Không coi đồng ý phạm vi là nghiệm thu hoặc ủy quyền phát hành. Proof ứng dụng giữ 0/0/0/0.


## Status

planned

## Lane

high-risk

## Product Contract

Là khách, tôi chỉ chia sẻ số điện thoại khi muốn liên hệ/đặt dịch vụ và chỉ có thể xem dữ liệu cá nhân của chính mình.

Chỉ lập backlog ngày 14/11/2026; chưa code/tạo tài khoản/nộp duyệt/phát hành. Plane: **Kế hoạch**, owner tracking mặc định `c0508g`. Ngày start/target **2026-11-14** là checkpoint soạn backlog, không phải deadline triển khai; timeline và nhân sự chờ duyệt.

## Relevant Product Docs

- `source/strategy/zalo-mini-app-2026-11-14/analysis.md`
- `source/strategy/zalo-mini-app-2026-11-14/audit-disposition.md`
- `docs/stories/epics/E11-zalo-mini-app/overview.md`
- `source/strategy/19 Kiến trúc đề xuất nội bộ WingsTravel Payload.md`

## Dependencies

US-097, US-098

Đây là thứ tự kỹ thuật trong docs, không tự gán reviewer/dependency trên Plane.

## Acceptance Criteria

- Xin quyền điện thoại đúng ngữ cảnh
- Xác minh Zalo và token tại backend
- Quản lý phiên qua header an toàn
- Kiểm tra ownership và site mỗi API
- Bảo vệ secret và danh tính khách
- Xử lý renewal, restart và thu hồi phiên

## Acceptance Details

### AC1 — Xin quyền điện thoại đúng ngữ cảnh

Xin quyền số điện thoại sau giải thích mục đích trong hành động cần thiết; từ chối hoặc hủy vẫn xem nội dung public.

### AC2 — Xác minh Zalo và token tại backend

Xác minh danh tính Zalo và exchange token qua backend theo tài liệu hiện hành; token giả, hết hạn hoặc dùng lại không được cấp phiên.

### AC3 — Quản lý phiên qua header an toàn

Dùng phiên xác thực qua header tương thích webview, có hết hạn/thu hồi; không phụ thuộc cookie website hoặc tin user ID phía client.

### AC4 — Kiểm tra ownership và site mỗi API

Kiểm tra chủ sở hữu và site trên mọi API nhu cầu/đơn; khách A không đọc/sửa bản ghi khách B dù thay ID, site hoặc channel.

### AC5 — Bảo vệ secret và danh tính khách

Giữ secret ở backend, hạn chế lạm dụng và che token/PII trong log; không tự gộp tài khoản theo số điện thoại hoặc chia sẻ liên thương hiệu.

### AC6 — Xử lý renewal, restart và thu hồi phiên

Xác định lưu/đổi mới token bằng cơ chế SDK hỗ trợ, phục hồi sau restart, logout/thu hồi; phone trùng không cho đọc hồ sơ có sẵn.

## Design Notes

Phone token và phone number không được coi là bằng chứng đủ cho mọi identity/session claim; xác minh app/audience và định danh theo cơ chế Zalo được review trong US-097. Tránh tài khoản CMS cho khách, tránh overrideAccess bỏ ownership. Liên kết tài khoản website nếu có là phạm vi riêng với xác minh rõ ràng, không merge tự động.

Chi tiết: `design.md`; thứ tự thực hiện: `execplan.md`; bằng chứng cần có: `validation.md`. Yêu cầu bổ sung từ review được ghi ở `audit-disposition.md`; AC ở overview là điều kiện nghiệm thu chính thức nếu design còn ở mức khung.

## Non-Goals

Không thay CMS, không tách app thương hiệu, không làm CRM đầy đủ/AI/eKYC/hộ chiếu; không deploy/publish hoặc gửi hồ sơ trong nhiệm vụ lập backlog này.

## Validation

- Provider giả lập và sandbox: invalid/expired/replayed token, provider timeout, denied permission.
- Integration hai khách/hai site, đổi ID, session hết hạn/thu hồi, endpoint list/detail/update.
- Thử preflight/Authorization trên webview thật; kiểm tra bundle/network/log không lộ secret.
- App restart/renew/logout/revoke, app/audience sai, phone trùng tài khoản khác không được merge hoặc đọc dữ liệu.

## Evidence

Chỉ có tài liệu yêu cầu ngày 14/11/2026. Chưa có bằng chứng triển khai. Harness unit/integration/E2E/platform = **0/0/0/0**; không dùng review tài liệu hoặc sync Plane làm proof sản phẩm.
