# US-105 — Kết nối OA và tư vấn các dịch vụ hệ sinh thái

## Phạm vi hiện hành — user duyệt 14/11/2026

**Phase 1: catalog không giá và tư vấn OA.** AC trong overview này áp dụng thay các gate booking/payment cũ.

Nguồn: `source/strategy/zalo-phase1-catalog-2026-11-14/decision.md`. Không giá ở DTO, mô tả, ảnh/banner hoặc share; không đơn/giữ chỗ/thanh toán. Bản tối thiểu chỉ mở OA, không form/phone/customer history. Design/execplan/validation và discovery cũ có customer/quote/payment là lịch sử hoặc yêu cầu phase sau; không dùng chúng làm gate phase 1. Không coi đồng ý phạm vi là nghiệm thu hoặc ủy quyền phát hành. Proof ứng dụng giữ 0/0/0/0.


## Status

planned

## Lane

high-risk

## Product Contract

Là khách WingsGroup, tôi muốn biết dịch vụ WingSide, WingsPass, WingsPlus, WingsCare, liên hệ đúng đội và đọc hướng dẫn chuẩn bị chuyến đi.

Chỉ lập backlog ngày 14/11/2026; chưa code/tạo tài khoản/nộp duyệt/phát hành. Plane: **Kế hoạch**, owner tracking mặc định `c0508g`. Ngày start/target **2026-11-14** là checkpoint soạn backlog, không phải deadline triển khai; timeline và nhân sự chờ duyệt.

## Relevant Product Docs

- `source/strategy/zalo-mini-app-2026-11-14/analysis.md`
- `source/strategy/zalo-mini-app-2026-11-14/audit-disposition.md`
- `docs/stories/epics/E11-zalo-mini-app/overview.md`
- `source/strategy/19 Kiến trúc đề xuất nội bộ WingsTravel Payload.md`

## Dependencies

Phase 1: US-098, US-099. US-101/102 chỉ cần khi bổ sung identity/form/referral dữ liệu khách ở phase sau.

Đây là thứ tự kỹ thuật trong docs, không tự gán reviewer/dependency trên Plane.

## Acceptance Criteria

- Giới thiệu dịch vụ và tư vấn đúng brand
- Kết nối OA theo quyền và quota thật
- Mở OA mà không chuyển hồ sơ khách
- Cấp hướng dẫn và kiểm tra điều hướng
- Xử lý mở OA lỗi và giữ nội dung đang xem
- Tách consent marketing liên thương hiệu

## Acceptance Details

### AC1 — Giới thiệu dịch vụ và tư vấn đúng brand

Hiển thị giới thiệu bốn dịch vụ từ nội dung được duyệt và luồng tư vấn đúng thương hiệu; không tự mở booking các dịch vụ này.

### AC2 — Kết nối OA theo quyền và quota thật

Kết nối OA theo quyền/liên kết đã xác minh; không ép quan tâm OA, không hứa tin miễn phí hoặc không giới hạn.

### AC3 — Mở OA mà không chuyển hồ sơ khách

CTA dùng registry OA chung, chỉ truyền tham chiếu tour/dịch vụ public đã kiểm tra nếu nền tảng hỗ trợ; không phone/token/PII hoặc tự gửi tin. Khách chủ động trao đổi; không tạo lead/order hoặc chuyển hồ sơ liên brand trong phase 1.

### AC4 — Cấp hướng dẫn và kiểm tra điều hướng

Hiển thị hướng dẫn chuẩn bị và điều kiện dịch vụ; kiểm tra link/deep link theo chính sách nền tảng, không đẩy khách ra web thanh toán.

### AC5 — Xử lý mở OA lỗi và giữ nội dung đang xem

OA không mở được hoặc khách quay lại: giữ tour/bộ lọc, hiện thông báo và cho thử lại chủ động; không báo đã gửi yêu cầu/giữ chỗ. Không tự gửi tin, retry gửi tin hoặc triển khai customer history trong phase 1.

### AC6 — Tách consent marketing liên thương hiệu

Không ép follow/phone/marketing để xem tour hoặc mở tư vấn. Phase 1 không broadcast, automation hoặc thu consent bằng form riêng; thông báo quyền riêng tư phản ánh luồng OA thực tế. Khi mở referral/marketing ở phase sau phải duyệt consent/version/withdraw và giới hạn dữ liệu trước.

## Design Notes

Tái sử dụng nội dung hệ sinh thái E09 và API projection được phép, không scrape/chụp website. OA là kênh chăm sóc, không authoritative store đơn hoặc quyền truy cập. Notification payload tối thiểu, token backend, audit không PII. MVP không làm chatbot AI, chiến dịch broadcast hay automation marketing đa tầng.

Chi tiết: `design.md`; thứ tự thực hiện: `execplan.md`; bằng chứng cần có: `validation.md`. Yêu cầu bổ sung từ review được ghi ở `audit-disposition.md`; AC ở overview là điều kiện nghiệm thu chính thức nếu design còn ở mức khung.

## Non-Goals

Không thay CMS, không tách app thương hiệu, không làm CRM đầy đủ/AI/eKYC/hộ chiếu; không deploy/publish hoặc gửi hồ sơ trong nhiệm vụ lập backlog này.

## Validation

- E2E bốn trang→tư vấn→routing đúng, mở OA/deny follow, đọc hướng dẫn trên hai nền tảng.
- Integration thiếu OA permission/quota, provider timeout, duplicate trigger, retry failure.
- Kiểm tra nhân viên brand khác không đọc lead, và không gửi tin sau consent/điều kiện không còn hợp lệ.

## Evidence

Chỉ có tài liệu yêu cầu ngày 14/11/2026. Chưa có bằng chứng triển khai. Harness unit/integration/E2E/platform = **0/0/0/0**; không dùng review tài liệu hoặc sync Plane làm proof sản phẩm.
